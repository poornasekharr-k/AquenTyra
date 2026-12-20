# Release checkpoint

The original application is on hold. The existing Vercel project has both public Supabase settings in Preview and Production. Deployment protection covers all environments. Anonymous access to https://aquen-tyra-qavr.vercel.app/ redirected to Vercel authentication. The separate sample deployment stays isolated.

## Verified locally

- TypeScript, ESLint, Next.js production build and startup. The runtime dependency audit reported zero known vulnerabilities.
- Chrome layout checks across 18 routes at 320, 375, 390, 430, 768, 1024 and 1440 pixels. Automated axe checks on those routes are a subset of accessibility testing.
- Water CRUD and double-click protection, invalid file handling, photo preview, manual steps, medicine editing and dose status, activity editing, CSV, preferences and failure states.
- Manifest and icons, Chrome installability checks, offline fallback, cache checks, notification simulations, recovery redirect and rate-limit simulations.
- Local PostgreSQL policy tests with separate identities before and after migration 0003. Hosted Account A tests verified login, private photo round trip, anonymous denial, water API, onboarding, analytics, persistence, logout and cleanup.

## Resume in order

1. Keep this a synthetic-only environment. Start the production build locally on port 3000. In the same browser request and complete Account B recovery at http://localhost:3000/auth/forgot-password. Wait for the email quota if needed. Update only the ignored local test configuration. Never send credentials or callback links in chat.
2. In Supabase Authentication, set the production Site URL to `https://aquen-tyra-qavr.vercel.app` for release. Retain the two localhost callbacks in the README and add both exact production callbacks below. Keep verification enabled.
   - `https://aquen-tyra-qavr.vercel.app/auth/callback?next=/onboarding`
   - `https://aquen-tyra-qavr.vercel.app/auth/callback?next=/auth/reset-password`
3. Use dedicated test accounts only. The ignored `.env.test.local` needs `AQ_TEST_A_EMAIL`, `AQ_TEST_A_PASSWORD`, `AQ_TEST_B_EMAIL` and `AQ_TEST_B_PASSWORD`. Before 0003 run `node tests/hosted.mjs --preflight` and then `node tests/hosted.mjs --profile`. The second command adds temporary records and exercises the legacy permission flow. Check cleanup before continuing. Never run it on a real account. The legacy flow does not verify recipient acceptance.
4. Run [check_workspace.sql](../supabase/check_workspace.sql) in the correct project. Confirm the owner policy, workspace RLS, private bucket, both functions and three evidence policies. Zero initial photo policies is expected after 0002. Review existing grants with the project owner. Migration 0003 pauses sharing for all accounts. If already applied, skip the legacy flow and never undo it to run a test.
5. Run [0003_private_release.sql](../supabase/migrations/0003_private_release.sql) once in the Supabase SQL Editor after review. Run [check_private_release.sql](../supabase/check_private_release.sql) and require all true. With photo consent enabled for the synthetic adult profiles, run `node tests/hosted.mjs --private-release`. Confirm both directions of isolation and denial of delegated reads. This hosted check is still pending.
6. Verify a fresh synthetic signup, confirmation, reset and sign-in. Test physical Android Chrome and iPhone Safari installation, camera, keyboard, permissions and background behavior. Keep delivery limitations visible.
7. Only after mandatory checks pass, build the original application from the verified commit on Vercel Hobby. Keep sample mode off. Test under protection first. Enable public access only for the production domain and verify HTTPS, public registration, recovery, private route redirects and persisted water logs. Update the README after verification.

## Test entry points

With the README test dependencies installed, use `node tests/isolation.mjs` for the local database, `node tests/public-production.mjs` and `node tests/pwa.mjs` sequentially for port 3197. With port 3000 running, use `node tests/recovery-browser.mjs`, `node tests/workspace-layout.mjs --forms`, `node tests/audit.mjs` and `node tests/browser.mjs`. The authenticated browser tests require synthetic Account A. Never commit browser sessions or private screenshots.
