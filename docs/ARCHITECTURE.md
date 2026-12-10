# LifeHub — Architecture

**Status:** Proposed target architecture. This document describes the intended direction, not functionality already implemented.

## 1. Architecture principles

- Start as a modular monolith: one deployable application with clear domain boundaries.
- Keep business rules out of presentation components.
- Treat every user's data as private and scoped to that user on the server.
- Prefer explicit, auditable operations over hidden automation.
- Keep AI optional and behind permission-aware application services.
- Avoid committing to external providers until requirements, costs, and data-processing terms have been reviewed.

## 2. Logical modules

| Module | Owns | Important boundaries |
| --- | --- | --- |
| Identity | Accounts, sessions, recovery, preferences | Authentication is not authorization; every data operation still checks ownership |
| Social | Friend requests, accepted relationships, blocks, invite links | Relationship visibility is private; rate-limit discovery and invitations |
| Planner | Tasks, events, reminders | Time zones and recurring schedules need explicit domain rules |
| Collaboration | Shared events, participants, roles, shared calendar projections | Membership and permissions are checked server-side on every operation |
| Finance | Accounts, categories, transactions, budgets, goals | Manual entry first; never collect banking credentials directly |
| Shared Expenses | Event expenses, participant allocations, event ledger | Integer minor units; expense allocation is separate from settlement |
| Payment Requests (future) | Explicit requests, provider checkout references, verified settlement state | No custody of funds; provider webhooks are authoritative; no card credentials stored |
| Shopping | Lists, items, stores, recurring templates | Lists can be shared only through explicit permissions |
| Habits | Habit definitions, check-ins, streak calculations | Store check-ins as events; calculate streaks from timezone-aware dates |
| Vault | Document metadata and secure file references | Private object storage, short-lived signed URLs, strict access checks |
| AI | User-authorized context and tool orchestration | Least privilege, explicit confirmation for consequential actions, auditable tool calls |
| Notifications | In-app and optional external delivery | User preferences, quiet hours, deduplication, and delivery status |

## 3. Application structure

The current Next.js App Router application is the UI foundation. As the project grows, organize code by domain rather than creating one large page component.

Suggested direction (target structure, not current folders):

    app/
      (auth)/
      (workspace)/
      api/
    components/
      ui/
      layout/
    features/
      planner/
      social/
      shared-events/
      shared-expenses/
      finance/
      shopping/
      habits/
      vault/
      assistant/
    lib/
      auth/
      db/
      validation/
      security/
      observability/

## 4. Data architecture

The production system needs a persistent database and migrations. The provider is intentionally undecided.

Baseline requirements:
- Every user-owned row has an owner identifier.
- Authorization is enforced on the server and, where supported, at the database policy layer.
- Foreign keys and unique constraints enforce important invariants.
- Monetary values use integer minor units or an exact decimal representation, never binary floating point.
- Store timestamps in UTC and retain the user's IANA timezone for calendar and habit rules.
- Add audit events for security-sensitive changes.
- Define retention, export, and deletion behavior before launch.
- Shared resources use explicit membership records and role-based permissions; never infer access from possession of an identifier.

## 5. Security and privacy baseline

- Use a maintained authentication solution; never implement password storage casually.
- Validate all untrusted input at the server boundary.
- Enforce authorization for every read and write, not just at the UI.
- Keep secrets in deployment secret storage; never in source control or client bundles.
- Use secure, HTTP-only, same-site cookies for browser sessions where applicable.
- Apply rate limits to authentication, AI, upload, friend discovery, and invitation endpoints.
- Restrict uploads by type and size; scan files before making them available.
- Use short-lived signed links for private files.
- Minimize analytics and avoid logging sensitive content.
- Provide export and account deletion workflows.
- Require explicit user confirmation before sending messages, moving money, deleting important data, or taking other consequential actions.
- For shared events, verify current accepted membership on every request and revoke access immediately when membership ends.
- Never represent a self-reported expense status as a confirmed bank transfer.

## 6. Payment boundary

The shared-expense ledger records who paid an original expense and how the cost is allocated. A payment request is a separate resource representing a participant's request to reimburse another participant. The current repository contains provider-independent request-state helpers only; it does not create checkout sessions, receive webhooks, or move money. Any future provider adapter must run server-side, verify signed webhooks, enforce idempotency, compare immutable amount/currency/recipient data, and keep provider secrets out of client code. A client redirect or self-reported status must never mark a request as paid. See [LIFEHUB_PAY_SPEC.md](./LIFEHUB_PAY_SPEC.md).

## 7. Transactional workflows and notifications

Shared writes must commit domain state, audit metadata, and outbox events atomically. External delivery runs after commit through a retryable worker; notification delivery must never determine whether a domain action succeeded. Outbox consumers are idempotent, claim work in bounded batches, and use backoff/dead-letter handling. Notifications are hints, never authorization grants. See [TRANSACTION_OUTBOX_DESIGN.md](./TRANSACTION_OUTBOX_DESIGN.md) for transaction boundaries, race handling, and required integration tests.

## 8. AI safety model

Life AI should not receive unrestricted database or account access.

1. The user asks for a task.
2. The application determines which data scopes are relevant.
3. The assistant receives only the minimum permitted context.
4. Read-only tools are preferred.
5. Write actions are previewed and require confirmation when consequential.
6. Every tool call is checked against the signed-in user's permissions.
7. The result and relevant audit metadata are recorded without unnecessarily storing sensitive prompts.

AI must never be the only way to access core product features.

## 9. Reliability and operations

Before public launch:
- Add automated unit, integration, and end-to-end tests.
- Add structured server-side logs and error monitoring.
- Define backup frequency and test restoration.
- Add health checks and uptime monitoring.
- Document incident response and vulnerability handling.
- Track performance against agreed budgets.
- Test keyboard navigation, screen readers, contrast, and reduced motion.

## 10. Decisions still open

The following decisions should be made after a small technical evaluation, not by assumption:
- Authentication provider and account recovery flow.
- Database and migration tooling.
- Private file storage provider.
- Email and push notification delivery.
- Hosting and deployment region.
- Mobile approach: installable PWA first, then assess native needs.
- AI provider, model routing, data retention, and user consent controls.
- Whether a regulated payment provider is ever needed; payment processing is not part of the shared-events MVP.
