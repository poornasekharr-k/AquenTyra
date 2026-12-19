# AQUENTYRA private mobile preview

The mobile preview uses the verified PWA commit 51e7bf7. Use only the owner account on approved devices, personal non-commercial Hobby use and synthetic data. Stop if payment, a trial, a public rollout or protection bypass is required.

## Before uploading anything

1. Verify the owner account is still on Hobby. Two projects were already linked to the same private repository. The mobile test uses the project with an existing deployment. Use an isolated export of the approved GitHub commit with only src, public, package.json, package-lock.json, next.config.ts and tsconfig.json. Verify exact Git file contents.
2. Require Vercel Authentication with All Deployments on both projects, including production domains. Check access, exceptions, grants and bypass settings. Standard Protection alone leaves production aliases exposed. Stop if the gate cannot be confirmed. Use the [private device plan](PRIVATE_DEVICE_TEST.md) instead.
3. Use only a synthetic Supabase project with verified email, both existing migrations, owner RLS and the private water-photos bucket. Check supabase/check_workspace.sql and do not change database policies. Do not use personal records or invite real caregivers. The Vercel gate protects the web app, not direct requests to Supabase.
4. Configure only NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY from the approved synthetic project's local configuration, scoped to Preview. These two public values are bundled into client JavaScript. Never upload .env files, account passwords, service keys, management tokens or test variables. Check for inherited variables. Keep existing local redirects.
5. The first deployment in a new Vercel project can target production even with a preview flag. Never use an empty project for this workflow. Use the existing protected project, explicitly select Preview and verify the production target remains unchanged. The repository disables automatic deployments from main. Keep this guard until release is approved.

## Before opening on devices

- Confirm Preview status. Verify the exact HTTPS hostname belongs to this project. Anonymous requests for /, /dashboard, /auth/login, /auth/callback, /api/health, /api/water-logs, /manifest.webmanifest, /sw.js and /icons/icon-192.png must encounter Vercel's gate. Test a separate signed-out browser and verify no production alias serves the app. Stop and remove the preview if any route exposes content. Never use a shareable bypass URL.
- In Supabase Authentication > URL Configuration, verify these two approved URLs with the exact verified preview origin in place of PREVIEW_ORIGIN. Do not change the global Site URL or use a wildcard.
  - PREVIEW_ORIGIN/auth/callback?next=/onboarding
  - PREVIEW_ORIGIN/auth/callback?next=/auth/reset-password
- Authenticate with Vercel first in the browser that will receive the email link. Check the protected manifest, service worker, icons and login screen load without HTML login redirects. Sign in to AQUENTYRA separately. Email confirmations and resets must finish in the browser profile that initiated them. Do not forward one-time links. If installation fails because of protection cookies, use private HTTPS instead of relaxing protection.

## Device checklist

Record pass, fail or pending per device with OS and browser versions. Exclude links, identifiers, images and account details from reports.

| Test | Android Chrome and iPhone Safari acceptance |
| --- | --- |
| Android install | Open the protected URL in Chrome. Use Install App or menu > Add to Home screen > Install. Launch using the new icon. |
| iPhone install | Open the protected URL in Safari. Use Share > Add to Home Screen. Enable Open as Web App when offered and tap Add. Launch via the icon. |
| Launch and access | Standalone window, appropriate icon and branded startup where supported. Reauthenticate at the Vercel gate if requested. Verify a signed-out browser remains blocked. |
| Layout | Rotate, increase text size, open the keyboard, switch profiles and use all five tabs and More. No cut-off buttons, unintended sideways scrolling or overlap with the home indicator. |
| Authentication | Use confirmed synthetic accounts. Check invalid login, valid login, refresh, logout, Back and relaunch. Verify no prior profile appears after logout. Test one recovery request in the same browser and stop on a quota warning. |
| Camera | With a synthetic adult profile and photo consent, photograph only a blank test card marked SAMPLE against a plain background. Disable location tagging. Test deny, cancel, allow, preview, remove and retry. Verify the entered amount stays manual and the image remains unverified. |
| Storage | Save a sample entry, refresh and sign in again. Verify owner visibility, anonymous denial, second-account denial and no photo through caregiver sharing. Confirm a minor cannot upload. Delete synthetic entries. If B cannot sign in, mark isolation pending. |
| Reminders | Test permission denied and granted, then Send Test Notification. On iPhone test from the Home Screen app. Check one scheduled synthetic dose, snooze, quiet hours and refill while open. Check tap-to-focus, lock, background and closing. Record observed results without assuming guaranteed delivery. |
| Offline | Disconnect, request a fresh dashboard navigation and confirm only the offline notice. Reconnect and retry. Verify no private responses in Cache Storage. |

## Teardown

Remove the two temporary redirect entries, synthetic records and evidence. Sign out of both services, uninstall both test apps, clear test site data and revoke notification permissions. Remove the preview and its Preview-only variables and confirm the URL is inaccessible. Preserve the existing private GitHub repository, Supabase policies and localhost setup.

References: [Vercel protection](https://vercel.com/docs/deployment-protection), [preview environments](https://vercel.com/docs/deployments/environments), [Git deployment control](https://vercel.com/docs/project-configuration/git-configuration), [Supabase redirects](https://supabase.com/docs/guides/auth/redirect-urls).
