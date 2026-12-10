# Backend bootstrap — authentication, database, and sync

**Status:** Preparation complete; no provider connection is active.

## What exists today

- The application remains local-first. Existing modules continue to use browser storage.
- The provider evaluation is recorded in [ADR-001](./ADR-001-AUTH-DATABASE.md); Supabase is the first proof-of-concept candidate, not an authorized or connected service.
- `lib/supabase-public-config.mjs` validates the two browser-safe Supabase settings and fails closed on partial or unsafe configuration.
- `.env.example` contains empty placeholders. `.env*` files are ignored by Git except this template.
- Unit tests cover missing settings, partial settings, URL validation, localhost development, and rejection of service-role-like keys.

## Safe local setup

1. Copy `.env.example` to `.env.local`.
2. Leave both values empty until a Supabase project is intentionally created.
3. When authorized, add only the Project URL and the publishable key from the project's API settings.
4. Never paste or commit a service-role key, database password, JWT signing secret, or SMTP credential.
5. Restart the Next.js dev server after changing environment variables.

The current application does not yet consume these values to create sessions or database connections. This is intentional: adding a connection before the project, auth flow, RLS policy set, and migration process are ready would create a false sense of security.

## Implementation sequence after provider authorization

### Phase 1 — Identity and sessions
- Add pinned `@supabase/supabase-js` and `@supabase/ssr` versions.
- Create separate browser and server clients; never share a privileged server client with the browser.
- Use cookie-backed SSR sessions and the supported Next.js 16 request interception convention.
- Implement sign-up, sign-in, email verification, sign-out, recovery, and session refresh.
- Add protected route behavior and server-side `getCurrentUser`; UI visibility alone is not authorization.

### Phase 2 — Database and isolation
- Convert reviewed PostgreSQL proposals into ordered, reversible migrations.
- Map authenticated provider user IDs to application profiles with explicit foreign keys.
- Enable RLS on every user-owned/shared table before exposing data through client APIs.
- Write policies for private ownership and accepted family/event membership.
- Test with at least two independent accounts: cross-user reads/writes must fail, removed members must lose access, and pending invitations must not grant resource access.
- Keep service-role credentials server-only and avoid them for ordinary user requests.

### Phase 3 — Data migration and synchronization
- Define a versioned export/import format for existing local Planner, Finance, Shopping, and Habits records.
- Build an explicit, previewable local-to-cloud migration with duplicate detection and rollback/retry behavior.
- Do not silently upload local data on first login.
- Use server/database change notifications only as a refresh signal; re-fetch authorized records from the source of truth.
- Add conflict handling, offline state, retry/backoff, and multi-device integration tests.

### Phase 4 — Release gates
- Verify account deletion/export and backup/restore.
- Review privacy terms, data region, pricing, quotas, and production availability.
- Run dependency/security audits, RLS tests, browser/mobile QA, and an independent security review.
- Keep payment functionality disabled until separately approved and reviewed.

## Required owner input

Before creating or connecting a real external project, the project owner must confirm the provider and create/authorize the development project. Share only the public Project URL and publishable key when ready. Do not share service-role credentials in chat.
