# AQUENTYRA Architecture

## Technology Stack (100% Free & Open Source)

- **Framework:** Next.js 16.5 (App Router, `proxy.ts` convention, Turbopack)
- **UI & Styling:** React 19, TypeScript 5, Tailwind CSS 4, Lucide React, shadcn-style primitives (`Button`, `Card`, `Badge`, `Input`, `Select`, `Textarea`)
- **Charts:** Recharts
- **Validation:** Zod
- **Backend Architecture:** Supabase PostgreSQL + Row-Level Security + Supabase Auth + Private Supabase Storage (`@supabase/supabase-js`, `@supabase/ssr`)
- **Browser APIs:** Browser Notification API, Web Speech API (`speechSynthesis`), HTML5 Canvas (client-side photo compression & EXIF stripping)

## Folder Structure

```text
aquentyra/
├── public/
│   ├── icons/                 # PWA icons, maskable PNG and Apple startup images
│   ├── images/                # Custom editorial wellness imagery
│   └── sw.js                  # Safe offline shell service worker
├── src/
│   ├── app/
│   │   ├── (workspace)/       # Authenticated / demo workspace routes
│   │   │   ├── dashboard/
│   │   │   ├── water/
│   │   │   ├── medicines/
│   │   │   ├── activity/
│   │   │   ├── family/
│   │   │   ├── caregivers/
│   │   │   ├── reminders/
│   │   │   ├── analytics/
│   │   │   ├── wearables/
│   │   │   ├── privacy/
│   │   │   └── settings/
│   │   ├── api/
│   │   │   ├── health/        # Honest health & mode endpoint
│   │   │   └── water-logs/    # Protected, Zod-validated sample API route
│   │   ├── auth/              # Login, register, forgot/reset password, callback
│   │   ├── onboarding/        # 5-step personalized setup wizard
│   │   ├── offline/           # Privacy-safe offline fallback page
│   │   ├── manifest.ts        # Web App Manifest
│   │   └── page.tsx           # Consumer wellness landing page
│   ├── components/
│   │   ├── landing/           # Interactive preview widget
│   │   ├── layout/            # Responsive sidebar + mobile bottom nav shell
│   │   ├── shared/            # BrandLogo, WaterBottle SVG, SW registrar
│   │   └── ui/                # Accessible design-system primitives
│   ├── lib/
│   │   ├── supabase/          # client.ts, server.ts, proxy.ts
│   │   ├── age-adaptive.ts    # Age calculation & 0–12 / 13–17 / 18–59 / 60+ rules
│   │   ├── demo-data.ts       # Synthetic multi-generational demo profiles
│   │   ├── i18n.ts            # English, Telugu, Hindi centralized translations
│   │   ├── image-utils.ts     # Client-side compression + EXIF metadata removal
│   │   ├── met.ts             # Documented MET calorie estimation (adults 18+ only)
│   │   ├── reminders.ts       # Quiet hours, Notification API, Web Speech API
│   │   ├── store.tsx          # Reactive workspace state + offline sync queue
│   │   ├── types.ts           # TypeScript domain models
│   │   ├── utils.ts           # Date, unit conversion, CSV export utilities
│   │   └── validation.ts      # Zod validation schemas
│   └── proxy.ts               # Next.js 16 session refresh & route guard proxy
└── supabase/
    ├── migrations/0001_initial_schema.sql
    └── seed.sql
```

## Database Tables (18 Normalized Tables)

`user_profiles`, `family_profiles`, `health_profiles`, `privacy_consents`, `guardian_permissions`, `water_goals`, `water_intake_logs`, `water_photo_records`, `medicine_schedules`, `medicine_dose_events`, `medicine_inventory`, `activity_records`, `notification_preferences`, `notification_history`, `caregiver_relationships`, `accessibility_preferences`, `language_preferences`, `wellness_achievements`.

Every table enables PostgreSQL Row-Level Security (RLS). Cross-profile isolation uses `public.owns_profile(profile_id)` and explicit caregiver scoping via `public.caregiver_can_view(profile_id, scope)`.
