# Private HTTPS test for Android and iPhone

Plan only. Start after separate approval. This exercise checks installation and offline behavior with synthetic demo data. It does not certify hosted Supabase access or real-world notification delivery.

## Access boundary

Use [Tailscale Personal](https://tailscale.com/pricing) only for eligible personal, non-commercial testing. Stop if a trial, payment, upgrade or public exposure would be necessary. Use a separate private network containing only the test computer and approved test phones. Check the device list, sharing and access rules before starting. Allow only the test phones to reach the computer on TCP 443. Remove broader allow rules in this dedicated network. Do not change an existing shared network.

[Serve](https://tailscale.com/docs/features/tailscale-serve) provides private access. Keep Funnel, public forwarding and router port forwarding off. Choose a neutral machine name before enabling MagicDNS and HTTPS. [Certificate transparency](https://tailscale.com/docs/how-to/set-up-https-certificates) can publish the hostname. Never include a person's name or medical information in it.

## Prepare an isolated build

1. Use a new local checkout of the verified commit outside any synced folder. Keep the original workspace untouched. Copy no environment files, browser profiles, logs, uploads or database snapshots. Use a shell without inherited Supabase or test account variables. Never add real credentials to this build.
2. In that checkout run the following in PowerShell. Leave the server running only during the test.

```powershell
npm.cmd ci
npm.cmd run build
npm.cmd run start -- --hostname 127.0.0.1 --port 3197
```

3. Confirm the loopback health endpoint at `http://127.0.0.1:3197/api/health` reports demo mode. Check the preview banner. Stop if any live account connection is present. Do not use a development server.
4. In a second terminal, after access checks, run `tailscale serve 3197` in the foreground. Check `tailscale serve status` and use the full HTTPS URL it prints. Verify a valid certificate without bypassing warnings. A device outside the network must fail to reach the site. Verify the LAN address on port 3197 is unreachable. Stop on any unexpected access.

## Physical acceptance checks

- Android Chrome: visit the private URL and use Install App or the browser install menu. Launch from the launcher.
- iPhone Safari: use Share, Add to Home Screen and Open as Web App where offered. Launch from the Home Screen.
- On both devices verify the branded icon, standalone opening, startup artwork where supported, rotation, keyboard, safe areas, five bottom controls, More drawer and large text. Use only built-in sample profiles and generated placeholder images. Do not use the camera roll or enter real wellness information.
- Check allowed and denied notification permissions, test notifications and quiet hours. Record browser and OS versions. Check the warning about closing the app and background delays. Do not depend on these alerts.
- With the app installed, disconnect networking and launch again. Expect only the offline page on a fresh navigation. Reconnect the private network and retry. Demo data persists in local storage by design. A hosted-data test would require separate approval and isolated synthetic accounts.
- Record only pass/fail observations without identifiers or screenshots of personal information.

## Shut down

Stop Serve and Next.js with Ctrl+C in their respective terminals. Confirm no active endpoint with `tailscale serve status` and retest from the phones. Uninstall both copies, clear site data including demo storage and notification permissions, and remove temporary device access. Keep GitHub private. Do not change Supabase redirects, policies, buckets or billing.
