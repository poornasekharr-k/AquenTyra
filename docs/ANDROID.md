# Android debug build and device checklist

Use a dedicated test phone or Android user profile with only synthetic Health Connect records, plus a disposable AQUENTYRA test account. Avoid connecting a personal step history while hosted security checks are pending.

The full Next.js application uses a proxy, cookies, API handlers and an authentication callback. A static export would lose these server features. The Capacitor build packages the same React workspace and a small local router. It authenticates with Supabase and uses the existing owner-scoped workspace and private bucket directly. No hosted page is loaded into the bridge. The public sample export stays separate.

## Build and install on Windows

1. In [Android Studio SDK Manager](https://developer.android.com/studio/intro/update), install SDK Platform 37, SDK Build-Tools and Platform-Tools. Review the licenses and copy the Android SDK Location. Use a JDK with Java 21 support and Node 26. The project includes a Gradle wrapper.
2. Set only the public URL and publishable key described in the README in the ignored root `.env.local`. Use the synthetic test project. Never bundle a service key or a test password.
3. For native registration and recovery links, allow these two exact URLs under Supabase Authentication → URL Configuration → Redirect URLs. Keep the existing web callback and email verification. Open the email on the phone where you requested it.

   - `app.aquentyra.wellness://auth/onboarding`
   - `app.aquentyra.wellness://auth/reset-password`

4. Run from the project root in PowerShell. Replace the SDK path if SDK Manager shows a different one. On a fresh clone, run `npm.cmd ci` first.

```powershell
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:CAP_TELEMETRY_DISABLED = "1"
npm.cmd run android:sync
if ($LASTEXITCODE) { throw "Client build failed" }
Set-Location android
.\gradlew.bat assembleDebug
if ($LASTEXITCODE) { throw "Android build failed" }
Set-Location ..
```

5. On the test phone, enable Developer options and USB debugging. Connect with a data cable, approve this computer and confirm one device shows as `device`. Install the debug build locally.

```powershell
$adb = "$env:ANDROID_HOME\platform-tools\adb.exe"
& $adb devices
& $adb install -r .\android\app\build\outputs\apk\debug\app-debug.apk
```

6. Open AQUENTYRA from the launcher. Disable USB debugging after testing. Do not upload the debug APK or generated assets.

## Physical acceptance checks

- Check [Health Connect availability](https://developer.android.com/health-and-fitness/health-connect/get-started). Use Android 14 or newer with Health Connect built in, or a compatible older phone with Health Connect installed and updated. Provide a synthetic step source in a clean test profile. AQUENTYRA never writes steps.
- Sign in with the owner test account and complete adult onboarding. Open Activity. No system permission prompt should appear until **Connect Health Connect**. Deny access and confirm manual entry works. Grant only step reading on a second attempt. After repeated denial, grant access in Health Connect settings.
- Compare a known total with the [local-day aggregate](https://developer.android.com/health-and-fitness/health-connect/aggregate-data). Refresh twice and reopen. Test overlapping data sources, a lower corrected total, no records, time zone change and midnight rollover. Check the app shows a source and never invents a reading.
- Set an optional step goal. Verify ring progress and distance. Adult walking calories require profile weight. The walking estimate is separate from logged activity calories to avoid double counting.
- Switch to another profile and a second account. Confirm no auto-import. Confirm a minor sees no calorie estimates, step goals or connection option. Revoke consent and OS access, then check no further updates occur. A manual total replaces today's count and stops automatic updates. Disconnecting does not erase previous records.
- Test a fresh login, registration, password reset, profile changes, water photos and private retrieval. Check camera/file selection, native back navigation, in-app reminders, quiet hours and accessibility. Reminder delivery while closed is unsupported.

Step sync runs on opening or resuming the active owner's workspace and every five minutes while visible. There is no background read permission or closed-app job. A working internet connection is required to load and persist the workspace. No migration is needed. Totals and a random installation identifier reside in the private profile. The caregiver summary omits both.

## Future iOS integration

`native/ios/HealthKitSteps.swift` prepares a read-only daily [HealthKit statistics query](https://developer.apple.com/documentation/healthkit/hkstatisticsquery). It is not registered or enabled. On macOS, add an iOS target, enable HealthKit, set a clear `NSHealthShareUsageDescription`, register the native adapter and callback scheme, and map the provider to `healthkit`. Treat missing results as unavailable. Verify permissions and daily totals on an iPhone before enabling the control.
