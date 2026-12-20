# Security and privacy

## Access

Supabase verifies sessions. The Next.js proxy protects workspace routes. The water API checks the authenticated user and profile ownership, validates inputs and uses revision checks. PostgreSQL RLS scopes the workspace to the authenticated owner. All profiles under one account are visible to that owner.

Migration 0002 replaced the initial photo policies with evidence_read, evidence_insert and evidence_delete. The bucket stays private. The owner prefix controls reads and deletes. Uploads also require an eligible adult profile with photo consent. The app redraws images on canvas and stores re-encoded JPEGs. Images may still contain identifying details. Avoid faces, labels or documents.

Migration 0003 restricts new profiles to adult account owners and blocks delegated reads. It leaves existing rows in place. The hosted UI suppresses new invitations and retains revocation. Do not rely on UI hiding for backend protection. Check [release status](RELEASE_STATUS.md) before any launch.

## Data lifecycle

- The browser uses session cookies. Auth, records and storage requests use no-store. The service worker has a connection-error fallback and does not cache personal responses. A connection is required to save.
- The client requests private photos near the visible history and releases temporary object URLs on unmount. Record changes use a revision check. Storage and PostgreSQL are separate systems. A failed cleanup can leave an unreferenced private file. Investigate save errors before retrying.
- Consent withdrawal pauses tracking. Exports and downloads are under the user's control. A confirmed deletion request sets an account metadata timestamp for manual review. It does not erase records or guarantee a response. An administrator must verify the request and handle private files and account data separately.
- Notifications may be visible on locked screens or audible. Enable them only on trusted devices. Delivery depends on permission, OS support and an open app.

No independent compliance certification or medical effectiveness is claimed. Use synthetic data until the release checks pass. Never include passwords, private credentials, session cookies, email links, database exports or personal photos in Git or deployment artifacts.
