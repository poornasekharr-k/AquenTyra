# AQUENTYRA — Your Personal Wellness Companion

[Open the live AQUENTYRA website](https://aquentyra-synthetic-demo.vercel.app)

The public demo runs entirely on synthetic examples. Account access and real health records remain separate while security testing continues.

**Tagline:** *"Small Habits. Healthier Days."*

AQUENTYRA is an open-source, free-tier-friendly personal and family wellness web application built with Next.js App Router, React, TypeScript, Tailwind CSS, Recharts, Lucide React, and Supabase. It helps people across every age group (children via guardian-managed profiles, teenagers, adults, and older adults) organize hydration, medicine schedules, refills, everyday movement, and calm reminders.

> **Medical Disclaimer:** AQUENTYRA helps you organize and track your wellness routines. It does not provide medical diagnosis, prescriptions or treatment and is not a substitute for professional medical advice.

---

## Features Built

- **Modern Consumer Wellness Landing Page (`/`)** with custom editorial imagery, interactive live dashboard preview, family wellness introduction, privacy & safety boundaries, and FAQ accordion.
- **Age-Adaptive Experience**:
  - **Children (0–12)**: Guardian-managed profiles, simple check-ins, no calorie tracking, no automatic hydration prescriptions.
  - **Teenagers (13–17)**: Habit-focused dashboard, joyful activity duration, hydration logging, parental consent gate, no weight-loss or appearance goals.
  - **Adults (18–59)**: Complete dashboard with water, medicines, activity, and optional MET-based energy estimates (clearly labeled as estimates).
  - **Senior Citizens (60+)**: Adjustable optional simplified mode, large text & buttons, voice reminders, refill tracking, and caregiver assistance.
- **Advanced Water Tracker with Photo-Supported Logging (`/water`)**:
  - Animated water bottle visualization, quick-add buttons, custom ml input, edit/delete history, user-defined or doctor-advised target (fluid restrictions override other settings).
  - Optional camera/gallery photo attachments with **client-side canvas compression and automatic EXIF/GPS metadata removal**. Photos are strictly supporting evidence for self-reported logs — never AI-verified proof.
- **Medicine Reminders & Refill Tracker (`/medicines`)**:
  - Flexible daily/weekday/as-needed schedules, multi-time reminders, status tracking (`taken`, `pending`, `skipped`, `missed`, `snoozed`), automatic stock deduction on taken doses, low-stock threshold alerts, manual refill logs.
- **Physical Activity Tracker (`/activity`)**:
  - 10 activity types, duration/intensity/notes, 7-day trend chart, and optional adult-only MET-based calorie expenditure estimator (Ainsworth et al., 2011).
- **Family Wellness Profiles (`/family`)**: Strictly separated records per family member, guardian consent confirmation for minors, instant profile switching, and dependent profile deletion.
- **Caregiver Mode (`/caregivers`)**: Explicit invitations, granular permissions, access history, and instant revocation.
- **Smart Reminders & Notifications (`/reminders`)**: Real Browser Notification API & Web Speech API voice reminder testing, quiet hours, snooze duration, timezone display, privacy-safe phrasing by default, and honest limitation notices.
- **Analytics & Printable Weekly Reports (`/analytics`)**: 7/14/30-day interactive Recharts trends, CSV export, printable layout, and clear self-reported vs clinical labels.
- **Daily steps** in Activity are entered manually from a phone or watch. Saving a new total replaces the previous entry for that day. CSV import remains available under Profile.
- **Multilingual Support**: English (`en`), Telugu (`te`), and Hindi (`hi`) via centralized dictionary (`src/lib/i18n.ts`). Medicine names and doctor instructions are never auto-translated.
- **Accessibility**: Dark mode, large text, high contrast, reduced motion, simplified mode, skip-to-content link, keyboard focus rings, and screen-reader labels.
- **Progressive Web App (PWA)**: Web App Manifest (`src/app/manifest.ts`), safe static-shell service worker (`public/sw.js` that never caches health records or private photos), online/offline indicator, and friendly `/offline` page.

---

## Installing AQUENTYRA

AQUENTYRA runs in a browser and can be installed as a Progressive Web App. The installed demo keeps the same sample-only restrictions.

Choose **Install App** from the landing page menu, dashboard sidebar or **Profile** on mobile. Install from a secure HTTPS origin or localhost. A development computer's localhost address is not accessible as localhost on a phone.

- Android phones and tablets can use the Chrome install prompt or browser menu.
- On iPhone or iPad use Safari, Share, Add to Home Screen, then Add. Enable Open as Web App if available.
- On desktop use Chrome or Edge installation controls, or Add to Dock in supported versions of Safari.

The public demo opens the interactive sample. The full application opens the dashboard or sign-in screen. An internet connection is required for account data. The offline screen does not queue edits. Reminders run in an open workspace and may be delayed in background tabs. Installation does not enable scheduled push delivery.

After a production build, run `node tests/pwa.mjs` with local Chrome and Playwright Core available. The test starts a temporary loopback server on port 3197, checks installability, touch layouts, the offline fallback and Cache Storage, then closes the server.

## Static sample for public review

Run `npm.cmd run build:demo` from the project root. This builds a separate, allowlisted static export in a temporary directory using the locked dependencies. Run `node tests/demo.mjs` with Playwright Core and Chrome to test the export. The generated directory path is recorded in `.next/cache/verified-demo-path.txt`.

Only the verified static **out** directory belongs in the isolated demo project. Do not attach Git, credentials, Supabase variables or account routes. The sample controls use in-memory state and reset on refresh. The landing-page sample flag by itself does not isolate the application. The full Next.js app without Supabase still uses local browser storage and is unsuitable for this fallback.

Keep the full app and repository restricted until hosted cross-account access, photo isolation, caregiver revocation and password recovery pass. No private configuration belongs in Git, including in earlier revisions.

## Storage modes

- **Without `.env.local` configured (Demo Mode):** Uses clearly labeled **synthetic sample data** stored locally in your browser (`localStorage`). No real passwords or health data leave your device. Auth pages honestly explain that real authentication activates once Supabase is connected.
- **With `.env.local` configured (Supabase Mode):** Uses real Supabase Authentication, PostgreSQL with Row-Level Security (migrations 0001 and 0002), and a private `water-photos` Storage bucket.

---

## Quick start on Windows

Use Node.js 26 with npm (the tested local runtime). From the repository root in PowerShell, start with synthetic demo data or configure Supabase below before starting the server. A fresh clone contains no environment files.

```powershell
# 1. Restore the locked dependencies in a fresh clone
npm.cmd ci

# 2. Run development server
npm.cmd run dev

# 3. Open in your browser
# http://localhost:3000
```

### Quality Checks

```powershell
npx.cmd tsc --noEmit
npm.cmd run lint
npm.cmd run build
node tests/wellness.mjs
```

---

## Supabase setup

1. Create a free account & project at [supabase.com](https://supabase.com) (free tier requires no paid plan).
2. In Supabase **SQL Editor**, run the entire file [`supabase/migrations/0001_initial_schema.sql`](./supabase/migrations/0001_initial_schema.sql).
3. Run [0002_workspace.sql](./supabase/migrations/0002_workspace.sql) once after 0001. Skip 0001 if it was already applied. Add these URLs to Authentication > URL Configuration > Redirect URLs for local testing.
   - `http://localhost:3000/auth/callback?next=/onboarding`
   - `http://localhost:3000/auth/callback?next=/auth/reset-password`
4. If both migrations are already applied, skip the migration steps. Run [check_workspace.sql](./supabase/check_workspace.sql) in the SQL Editor to inspect the configuration. Migration 0002 replaces the original photo policies with three workspace policies. Keep the bucket private, RLS enabled and email verification on. Create `.env.local` at the repository root if missing and replace both placeholders locally.
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_REPLACE_ME
   ```
   > **Security warning:** Never put `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` or any `NEXT_PUBLIC_*` variable.
5. Restart `npm.cmd run dev`. Open confirmation and recovery links in the browser that requested them.

### Cloud implementation and local checks

The dashboard and water API use one versioned JSONB document per owner in wellness_workspaces (8 MB limit). Migration 0002 leaves earlier normalized records in place and does not import them or local demo data. Photos are separate private objects. Allow photo storage or caregiver access in Privacy first. The caregiver supplies their confirmed email and account code from Caregivers. Sharing is read-only and limited to selected summaries. Revocation takes effect on save and open views refresh every 30 seconds.

Medicine notifications run for the active profile in an open workspace using device time. Enable medicine notifications in Reminders. Cloud saves require a connection. Wait for Saving to clear before signing out. A concurrent edit requires reload.

Run the isolated policy test with these PowerShell commands. It uses simulated auth identities and storage metadata, with no hosted requests.

```powershell
npm.cmd install --prefix "$env:TEMP\aq-dbtest" @electric-sql/pglite --ignore-scripts --no-audit --no-fund
$env:NODE_PATH="$env:TEMP\aq-dbtest\node_modules"
node tests/isolation.mjs
```

For hosted verification use two separate synthetic accounts in different browser profiles. Check that B cannot read A's workspace or private object through the authenticated API. Grant only water access to B, verify that notes, photos and medicines stay private, then revoke and refresh. Use synthetic data until all hosted checks pass.

---

## Backup scope and known limitations

- Git preserves application source, static assets, migrations and reusable synthetic tests. Hosted records, uploaded photos, authentication accounts, browser storage and local configuration require separate handling. Never commit database dumps, credentials or exported wellness reports.
- Hosted tests may send email or temporarily write records. Use a dedicated test project and two confirmed synthetic accounts. Set `AQ_TEST_A_EMAIL`, `AQ_TEST_A_PASSWORD`, `AQ_TEST_B_EMAIL` and `AQ_TEST_B_PASSWORD` only in the ignored `.env.test.local`. Browser tests also need local Chrome and optional Playwright Core and axe-core packages.
- Account B sign-in, live password recovery, hosted two-account isolation and caregiver revocation still need confirmation. If Supabase limits email requests, wait before retrying. Local policy tests alone cannot verify hosted configuration.
- Reminders depend on browser permissions and an active workspace. Background delivery and physical-device accessibility remain unverified. Use synthetic records until testing is complete.

---

## Additional Documentation

- [`docs/ARCHITECTURE.md`](./docs/ARCHITECTURE.md) — Folder layout, data flow, and database schema overview.
- [`docs/SECURITY_AND_PRIVACY.md`](./docs/SECURITY_AND_PRIVACY.md) — Privacy-by-design controls, RLS model, known limitations, and testing checklist.
