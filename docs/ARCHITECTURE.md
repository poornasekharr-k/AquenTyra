# AQUENTYRA architecture

The original web app uses the Next.js App Router. Auth callbacks, protected routes and the water API require a server. The separate sample export has no production role.

## Request path

1. The landing page and authentication routes are public within the application. Supabase Auth handles email confirmation and recovery. The callback exchanges a PKCE code and restricts destinations.
2. The Next.js proxy checks the session for workspace requests. The browser opens the authenticated owner's workspace in [cloud.ts](../src/lib/cloud.ts). A new account starts with empty collections and enters onboarding.
3. [The provider](../src/lib/store.tsx) coordinates the active profile, local calendar date, consent, reminders and queued online saves. A stale revision produces a visible save error. There is no durable offline queue.
4. [The water API](../src/app/api/water-logs/route.ts) operates on the same workspace under the caller's session. It supports idempotency keys for retrying a water entry.
5. The Water screen fetches private objects as needed. New images are compressed and uploaded separately. The workspace persists file references without preview bytes.

## Database evolution

- 0001 creates the relational schema for profiles, permissions, logs, preferences, caregiver relationships and storage.
- 0002 adds wellness_workspaces. The owner UUID references auth.users. A revision UUID protects concurrent changes. The JSONB body holds profile-scoped logs and settings with an 8,000,000-byte limit. The migration replaces the earlier storage policies and adds scoped sharing functions.
- 0003 pauses sharing and new dependent profiles for the adult-only release. See the [release checklist](RELEASE_STATUS.md) for deployment state.

## Presentation

The workspace shell provides a desktop sidebar and five mobile destinations. Tailwind CSS and shared UI components support accessibility preferences. The app manifest, home-screen icons and service worker support installation. Reminder timers run while the application is active. Movement and step records come from manual input or explicit file imports.
