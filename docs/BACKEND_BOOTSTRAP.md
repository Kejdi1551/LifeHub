# Backend bootstrap — authentication, database, and sync

**Status:** Supabase SSR clients and the first authentication flow are implemented on the development branch. Live account creation, email delivery, and recovery still require a local end-to-end test against the project.

## Implemented

- Separate browser and server Supabase clients using the public Project URL and publishable key.
- Next.js 16 request proxy refreshes/verifies cookie-backed sessions and protects application routes when Supabase is configured.
- Sign-up with optional display name and email confirmation callback.
- Password sign-in and sign-out.
- Password reset email request, callback exchange, and password update.
- Friendly generic authentication errors; raw provider errors are not exposed to the UI.
- Local-first preview remains available when the public Supabase settings are absent.

## Local configuration

1. Keep `.env.local` in the project root and ensure it contains only:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - `NEXT_PUBLIC_SITE_URL` (optional for local development; set to the exact HTTPS application origin when deploying, without a trailing path)
2. Never paste or commit a service-role key, database password, JWT signing secret, or SMTP credential.
3. Restart the Next.js dev server after changing environment variables.
4. In Supabase Authentication URL Configuration, set the local Site URL to `http://localhost:3000` and add `http://localhost:3000/auth/callback` to the allowed redirect URLs. Add the exact production callback URL only when a production domain exists.
5. Email confirmation must be enabled for the intended production policy. For local testing, use the confirmation email delivered by the Supabase project; delivery limits and SMTP configuration depend on the project settings.

## Important boundaries

- Authentication is not yet a complete production identity platform. It needs end-to-end testing with the actual Supabase project, email delivery checks, rate-limit review, and account lifecycle QA.
- A private `public.profiles` migration now defines per-user display name, locale, and default currency with RLS. Apply `supabase/migrations/202612110001_profiles.sql` in the Supabase SQL Editor before using profile features.
- Existing Planner, Finance, Shopping, Habits, and Family data remain browser-local. There is no cloud sync or database-backed ownership yet.
- The PostgreSQL schema proposal is not an applied migration. No production tables or RLS policies have been deployed.
- Do not silently upload local browser data on first login.

## Next implementation phases

### Phase 1 — Identity hardening
- Verify sign-up, confirmation, sign-in, session refresh, sign-out, reset, and expired-link behavior against the real project.
- Apply the profile migration and verify self-only RLS behavior with two accounts.
- Build profile settings and onboarding for locale and default currency.
- Add abuse controls, rate-limit review, and safe account deletion/export workflows.

### Phase 2 — Database and isolation
- Convert reviewed PostgreSQL proposals into ordered, reversible migrations.
- Enable RLS on every user-owned/shared table before exposing data through client APIs.
- Write and test policies for private ownership and accepted family/event membership.
- Test with at least two independent accounts: cross-user reads/writes must fail, removed members must lose access, and pending invitations must not grant resource access.
- Keep service-role credentials server-only and avoid them for ordinary user requests.

### Phase 3 — Data migration and synchronization
- Define a versioned export/import format for existing local Planner, Finance, Shopping, and Habits records.
- Build an explicit, previewable local-to-cloud migration with duplicate detection and rollback/retry behavior.
- Add conflict handling, offline state, retry/backoff, and multi-device integration tests.

### Phase 4 — Release gates
- Verify account deletion/export and backup/restore.
- Review privacy terms, data region, pricing, quotas, and production availability.
- Run dependency/security audits, RLS tests, browser/mobile QA, and an independent security review.
- Keep payment functionality disabled until separately approved and reviewed.
