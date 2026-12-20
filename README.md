# AQUENTYRA

**Every Drop Counts.** Small Habits. Healthier Lives.

AQUENTYRA helps adults answer two everyday questions. How much water have I logged today? How does that compare with my own goal? A quick entry updates a water bottle and a readable total. The same account keeps activity and medicine records alongside hydration history.

**Release status** &middot; The [production address](https://aquen-tyra-qavr.vercel.app/) is access-restricted. Public launch is pending [hosted security verification](docs/RELEASE_STATUS.md). Use synthetic records only during testing.

![AQUENTYRA landing page on desktop](docs/screenshots/landing-1440.jpg)

## A daily routine

1. Create an account, verify your email and choose a display name. Confirm adult eligibility and privacy preferences. Height, weight and hydration targets are optional.
2. Log 100, 200, 250 or 500 ml in one tap or enter a custom amount. Review the local day's progress, correct entries or remove them. Optional photos document what the user submitted. They cannot verify consumption or measure volume.
3. Set a first water check-in, interval and quiet hours. Manage medicine times, stock, refill reminders, snooze and dose history.
4. Record steps manually and log workouts with duration and optional distance. Adults can opt into calorie estimates. The website does not read native health sensors.
5. Compare weekly and monthly records and download CSV reports. Review consent, export personal information and request account deletion in settings.

## Screenshots

These are Chrome captures of the application using a synthetic profile and intercepted workspace responses. The landing page preview uses labeled examples.

| Welcome | Home | Water |
| --- | --- | --- |
| ![Mobile landing page](docs/screenshots/landing-390.jpg) | ![Mobile dashboard](docs/screenshots/dashboard-390.jpg) | ![Quick water entry](docs/screenshots/water-390.jpg) |

[Desktop dashboard](docs/screenshots/dashboard-1440.jpg) &middot; [Desktop water log](docs/screenshots/water-1440.jpg)

## How it works

| Layer | Implementation |
| --- | --- |
| Browser | Next.js App Router, React, TypeScript, Tailwind CSS, Lucide and Recharts |
| Sessions | Supabase Auth, PKCE email callbacks, session cookies and Next.js route protection |
| Records | Supabase PostgreSQL with owner RLS and revision-checked workspace writes |
| Images | Browser canvas compression, authenticated private Storage reads and temporary object URLs |
| API | Next.js route handlers and Zod validation for water requests |
| Installation | Manifest, standalone display, home screen icons and a service worker with a connection-error page |

The active data path uses one versioned workspace per owner. It holds profiles, consent, logs, medicine events, reminders and preferences. Photo files live separately. The original relational tables remain in place. See [architecture](docs/ARCHITECTURE.md) and [privacy controls](docs/SECURITY_AND_PRIVACY.md).

## Local setup

Use Node.js 24, npm, Git and a dedicated Supabase test project with email verification enabled. Use the Windows commands below or omit the .cmd suffix on other platforms.

```powershell
git clone https://github.com/poornasekharr-k/AquenTyra.git
Set-Location AquenTyra
npm.cmd ci
```

Create an ignored `.env.local` in the repository root. Supply your own project URL and public publishable key. Both are browser configuration. Never substitute a secret or service-role key.

```dotenv
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
```

For a new isolated database only, apply the numbered files in [supabase/migrations](supabase/migrations) in order. On an existing project, inspect [workspace checks](supabase/check_workspace.sql) first and apply only missing migrations. Read the [release procedure](docs/RELEASE_STATUS.md) before changing hosted access. Leave the photo bucket private.

Allow both local email callbacks in Supabase Auth. Use the same browser for the request and returned email link.

- `http://localhost:3000/auth/callback?next=/onboarding`
- `http://localhost:3000/auth/callback?next=/auth/reset-password`

```powershell
npm.cmd run dev
```

Open [localhost](http://localhost:3000). A configured account starts with empty logs. The independent sample build is excluded from the release workflow.

## Verification

```powershell
npx.cmd tsc --noEmit
npm.cmd run lint
node tests/wellness.mjs
node tests/steps.mjs
node tests/pwa-notifications.mjs
npm.cmd audit --omit=dev
npm.cmd run build
npm.cmd run start -- -H 127.0.0.1 -p 3000
```

The optional integration suite uses Chrome, playwright-core, axe-core and @electric-sql/pglite. Install those test packages separately with `npm.cmd install --no-save --package-lock=false playwright-core axe-core @electric-sql/pglite`. See [test prerequisites and release gates](docs/RELEASE_STATUS.md). Keep account credentials out of the build environment.

## Install the web app

Open the HTTPS site after release and choose **Install App**. On Android use Chrome's menu and select **Install app** or **Add to Home screen**. On iPhone or iPad use Safari, **Share**, **Add to Home Screen**, then **Add**. On desktop use the browser's install option where available.

## Limits and next steps

- Records require a connection. Closing the app stops timers and background tabs can miss alerts. Browser permissions, power saving and OS settings affect delivery. Keep an independent alarm for important reminders.
- Goals are personal. Calorie values are estimates. AQUENTYRA provides a record of user entries and offers no medical diagnosis, dose advice or emergency monitoring.
- New family profiles and sharing are paused in the hosted UI. Backend enforcement requires migration 0003. Account deletion requests need administrator follow-up.
- Future work includes verified invitation acceptance, independent privacy review, physical-device testing and more granular storage for long histories.

**Developer** &middot; Poorna Sekhar, SRM University-AP
