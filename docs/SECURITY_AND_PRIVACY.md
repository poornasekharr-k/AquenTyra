# Security, Privacy, Limitations & Research Notes

## Privacy & Security Controls Implemented

1. **No Fake Authentication:** Live auth flows connect exclusively to Supabase Auth (`signInWithPassword`, `signUp`, `resetPasswordForEmail`, `updateUser`, PKCE callback exchange).
2. **Row-Level Security (RLS):** Enabled on all 18 PostgreSQL tables in `supabase/migrations/0001_initial_schema.sql`.
3. **Private Photo Storage:** `water-photos` Supabase Storage bucket is created with `public = false`, 5 MB limit, MIME allowlist (`jpeg`, `png`, `webp`), and owner-folder access rules (`{owner_user_id}/{profile_id}/{filename}`).
4. **EXIF/GPS Metadata Removal:** `compressAndStripPhoto()` redraws selected images onto a fresh HTML5 canvas before preview or upload, removing camera EXIF and GPS metadata automatically.
5. **Offline privacy** - The service worker uses a self-contained public fallback for failed page navigations. It writes no responses to Cache Storage and retires only legacy AQUENTYRA shell caches. Supabase client requests use no-store. Session cookies remain necessary for sign-in.
6. **Voice Privacy Shield:** By default, voice reminders avoid speaking specific medicine names aloud.
7. **Server-Side Validation:** API routes (`/api/water-logs`) verify auth sessions and validate payloads using Zod.
8. **No Exposed Service Role Keys:** Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are referenced in frontend code.

## Regulatory Disclaimer

AQUENTYRA does **not** claim GDPR, HIPAA, COPPA, or any other formal regulatory compliance without independent legal and technical verification. Real children's health data should only be collected after appropriate guardian consent, legal review, and security verification.

## Known Limitations (Free Tier & Browser APIs)

- **Browser Notifications & Voice Reminders:** Depend on user permission, open tab / browser support, battery saver settings, and OS restrictions. AQUENTYRA is **not** a guaranteed medical alarm system.
- **Photo-Supported Water Logs:** Photographs are supporting evidence only — ordinary photos cannot accurately measure water consumed.
- **Calorie Expenditure Estimates:** Based on published MET reference values (Ainsworth et al., 2011 Compendium of Physical Activities). Estimates vary by individual and are shown only to eligible adult users (18+).
- **Local Demo Storage:** In Demo Mode (before connecting Supabase), entries persist in browser `localStorage`; large numbers of photos can hit browser storage limits.
- **Email Invitations & Missed-Dose Caregiver Alerts:** Require configuring Supabase Auth email/Edge Functions or a verified free-tier email provider. AQUENTYRA never marks unverified notifications as delivered.

## Research-Informed Design References

- **JMIR Medication Reminder Reviews:** Design informed by findings emphasizing flexible scheduling, reduced notification fatigue, snooze/skip options, and non-judgmental feedback.
- **University of Wisconsin–Milwaukee Usability Research:** Informed accessible typography, generous touch targets, optional simplified layouts, and caregiver collaboration options.
- **FIU Wearable & Activity Research:** Informed transparent disclosure of activity/calorie estimation uncertainty and modular future-ready import design.

*Note:* Published research about other wellness applications informs design choices; it does **not** prove AQUENTYRA itself is clinically effective.

## Multi-Account RLS Testing Checklist (Run After Connecting Supabase)

- [ ] Register two test accounts (Account A and Account B) using synthetic data.
- [ ] Create a dependent profile under Account A and add a water log & medicine schedule.
- [ ] Confirm Account B receives zero rows when querying `family_profiles`, `water_intake_logs`, `medicine_schedules`, or `activity_records` for Account A's UUIDs.
- [ ] Upload a water photo under Account A and confirm Account B cannot read or delete that object from the `water-photos` bucket.
- [ ] Invite Account B as a caregiver with `viewWater = true`, `viewMedicines = false`; confirm Account B can view water logs only, then revoke access and confirm immediate loss of visibility.
