# ADR-001: Authentication and database provider evaluation

**Status:** Proposed evaluation order; no provider selected and no external project created.
**Date:** 2026-12-10

## Context

LifeHub is a Next.js 16 App Router application. Friends and shared events require:
- durable user identities and sessions;
- relational data for friend relationships, event membership, and expense shares;
- authorization that is enforced for every read and write;
- a shared database that can support two independent users and multiple devices;
- a deployment path that does not require us to operate a database server ourselves.

The collaboration model is relational. A hosted PostgreSQL database is a natural fit. The browser's localStorage is not a suitable source of truth for shared data.

## Candidates

### A. Supabase (Postgres + Auth + Row Level Security)

Advantages:
- PostgreSQL, authentication, and database access policies are available in one platform.
- Its official Next.js SSR guide uses cookie-backed sessions and the `@supabase/ssr` package.
- Row Level Security can provide a second authorization boundary close to the data.
- The current pricing page lists a Free tier with 50,000 monthly active users, 500 MB database, 5 GB egress, and two active projects; free projects pause after one week of inactivity.
- Current Pro pricing starts at USD 25/month. Compute and usage limits must be checked before production use.

Risks and safeguards:
- The current SSR helper package is documented as beta; pin versions, review release notes, and test session refresh on the exact Next.js version.
- RLS policies must be designed and tested before any shared table is exposed.
- Never put a service-role key in browser code. Prefer user-scoped server clients for ordinary operations.
- A free project that pauses is suitable for development, not a production availability promise.

Official references:
- https://supabase.com/pricing
- https://supabase.com/docs/guides/auth/server-side
- https://supabase.com/docs/guides/auth/server-side/creating-a-client

### B. Clerk + separate PostgreSQL provider

Advantages:
- Clerk provides prebuilt sign-up/sign-in/profile UI and a dedicated authentication product.
- It can shorten the time needed to create polished account screens.

Trade-offs:
- Requires a separate database provider and explicit identity mapping between Clerk user IDs and application records.
- Webhooks and synchronization add failure modes that must be handled idempotently.
- Two vendors mean two sets of pricing, privacy terms, operational dependencies, and configuration.
- Clerk's current pricing page lists a free Hobby plan with up to 50,000 monthly retained users per application; database costs are separate.

Official reference:
- https://clerk.com/pricing

### C. Self-managed authentication + hosted PostgreSQL

Not recommended for the first release. It would make the project responsible for password handling, session security, recovery, email verification, and security maintenance before the product has a working collaboration MVP.

## Initial recommendation

Evaluate Supabase first for a small proof of concept because it combines PostgreSQL, Auth, and database-level policies in one integration and matches the current Next.js stack. This is a recommendation to evaluate, not a final provider selection.

Before adoption:
1. Confirm the account owner, region, data residency needs, and current pricing.
2. Create a non-production project only after the project owner explicitly authorizes it.
3. Verify cookie-based session refresh on Next.js 16.
4. Implement RLS policies for profiles, friendships, events, event members, expenses, and shares.
5. Test cross-user isolation, invitation acceptance, block behavior, and immediate access revocation.
6. Confirm export, deletion, backup, and recovery procedures.
7. Keep credentials in deployment secrets and local `.env.local`; commit only `.env.example` with empty placeholders.

## Decision gate

No external account, database project, paid plan, billing method, or credential has been created or requested by this ADR. The user must explicitly authorize the provider and project setup before that step.

## Consequences for current code

- Keep domain rules in provider-independent modules.
- Do not add a fake login or pretend localStorage records are shared.
- Add database migrations and server-side repositories only after provider selection.
- Preserve the current local Planner behavior until a real authenticated migration path is designed.
