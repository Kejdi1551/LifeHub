# LifeHub — Transaction and Outbox Design

**Status:** Provider-neutral implementation design. These are required transaction semantics, not deployed database functions or live API behavior.

## 1. Transaction boundary

Each user action that changes shared state must be one database transaction. Validate input before opening the transaction where possible, then re-check identity, permissions, current state, and mutable relationships inside it. Use parameterized SQL and database constraints as a final integrity boundary.

Recommended isolation is `READ COMMITTED` with explicit row locks for state transitions and uniqueness constraints for races. Use `SERIALIZABLE` only for operations whose invariants cannot be safely protected with targeted locks/constraints, and retry serialization failures with a bounded policy. Never hold a transaction open while calling an email, push, AI, or payment provider.

## 2. Atomic workflows

### A. Send friend request

1. Resolve actor from the verified session; ignore any client-supplied actor ID.
2. Normalize the user pair (`low_id`, `high_id`) deterministically.
3. Begin transaction and lock/read the pair's friendship row, if present.
4. Reject self-request, blocked relationship, or disallowed duplicate state.
5. Insert or transition the single canonical friendship row under its unique pair constraint.
6. Insert audit event and recipient notification/outbox record in the same transaction.
7. Commit; return the canonical relationship state.

Concurrent duplicate requests must converge on one row. A unique-constraint race should be translated to a stable conflict or existing-resource response, not a 500.

### B. Redeem friend invite link

1. Receive the raw token once; hash it using a server-side cryptographic hash strategy before lookup.
2. Begin transaction and select the invite row by hash `FOR UPDATE`.
3. Verify not expired, revoked, or used; reject inviter self-redemption and blocked pairs.
4. Mark the invite as used and create/transition the canonical friendship row in the same transaction.
5. Insert audit and outbox records; commit.

Locking the invite row ensures two concurrent redeemers cannot both consume a single-use token. Never log the raw token or return it after creation.

### C. Create shared event

1. Validate title, timestamps, end-after-start, IANA timezone, currency, and optional location.
2. Begin transaction; insert the event using the session user as organizer.
3. Insert exactly one accepted `organizer` membership for that same user.
4. Insert audit record; commit.

Event and organizer membership must either both exist or neither exist. Enforce the one-organizer invariant with a deferred constraint trigger or a trusted transaction function plus integration tests; ordinary row checks alone do not guarantee it.

### D. Accept event invitation

1. Begin transaction; lock the event and the invitee's membership row.
2. Verify the session user is the invited user, invitation is still pending, event is not cancelled, and current block/eligibility policy permits acceptance.
3. Transition membership to accepted, set `joined_at`, clear `left_at`.
4. Insert organizer notification and audit record/outbox event.
5. Commit.

Do not trust a stale invitation preview. A removed, declined, cancelled, or expired invitation cannot be accepted by replaying an old request.

### E. Create expense and allocations

1. Validate description, positive integer `amount_minor`, currency, unique participant IDs, and exact allocation sum.
2. Begin transaction; lock event row and relevant membership rows.
3. Verify event is active and creator, payer, and every share participant are currently accepted members; verify creator has expense permission.
4. Verify expense currency equals event currency.
5. Insert expense and all share rows; rely on composite foreign keys and unique constraints for event/participant integrity.
6. Verify `SUM(shares.amount_minor) = expense.amount_minor` inside the transaction. For high assurance, use a deferred constraint trigger or a single trusted database function so no alternate write path can bypass it.
7. Insert audit and outbox rows; commit.

Never create the expense first and insert shares in later requests. A partial allocation is an invalid ledger state.

### F. Create payment request (future; disabled until provider and compliance approval)

1. Begin transaction; lock the share and source expense.
2. Verify current membership, debtor/payee relationship, amount, currency, and absence of another active request for the share.
3. Insert immutable request snapshot in `requested` state and audit record.
4. Commit. Only after commit may a server-side provider adapter create checkout, using an idempotency key derived from the internal request ID.
5. Store provider references only after validating provider response; do not mark paid from browser redirects.

Provider calls must not occur inside a database transaction. If checkout creation fails, record a retryable failure state without changing the underlying expense/share. Payment confirmation remains webhook-only.

### G. Process provider webhook (future)

1. Verify provider signature against the exact raw request body before trusting any fields.
2. Begin transaction and insert `(provider, provider_event_id)` into the webhook ledger with unique constraint.
3. If already present and processed/ignored, return idempotent success. If present but retryable, acquire a lock and resume safely.
4. Lock the payment request; compare provider payment reference, amount, currency, parties, and allowed current-state transition.
5. Apply the transition and set timestamps; append audit and notification/outbox records.
6. Mark webhook ledger row processed and commit.

Webhook delivery is at-least-once. Exactly-once effects are achieved through durable event deduplication and idempotent transaction logic, not by assuming the provider sends an event once.

## 3. Transactional outbox

### Why

Creating an event and then sending a notification directly is unsafe: the database commit may succeed while delivery fails, or delivery may happen before a transaction later rolls back. Instead, write an outbox event in the same transaction as the domain change. A separate worker delivers it after commit.

### Required record fields

- `id`: immutable event ID.
- `event_type`: allowlisted domain event, e.g. `friend.requested`, `event.invited`, `event.updated`, `expense.created`.
- `aggregate_type` and `aggregate_id`: resource identity.
- `recipient_id`: intended recipient; never infer access from this notification.
- `payload`: minimal non-sensitive metadata; avoid copying private event descriptions, locations, expense details, email addresses, or raw invite tokens.
- `created_at`, `available_at`, `attempt_count`.
- `locked_at`, `locked_by` for worker claims.
- `delivered_at` and bounded `last_error_code`.

Add a unique deduplication key scoped to the intended recipient and domain event. Workers claim due rows in small batches using `FOR UPDATE SKIP LOCKED`, commit the claim, deliver outside the transaction, then record success or retry with bounded exponential backoff and jitter. Dead-letter repeatedly failing rows for operator review. Do not delete undelivered records silently.

### Delivery semantics

- In-app notification row creation should be idempotent and can be performed by the same transaction or by an outbox consumer with a unique constraint.
- External email/push delivery is best-effort and retryable; it must not affect the committed event/friendship/expense state.
- A notification is a hint, not an authorization token. The recipient must pass normal resource authorization when opening it.
- User preferences, quiet hours, and channel consent are checked by the delivery worker.
- Keep payloads minimal and redact secrets and sensitive content from logs.

## 4. Audit trail

Audit events record security-sensitive actions (friendship changes, blocks, event membership/role changes, expense creation/voiding, payment state transitions). They are written in the same transaction as the change. Store actor, action, resource, timestamp, and minimal structured metadata. Do not store credentials, raw tokens, full payment instrument data, or unnecessary personal content. Access is restricted to authorized operational workflows.

## 5. Concurrency and failure tests

Required integration tests against the selected database:

- Two concurrent redemptions of one invite token: exactly one succeeds.
- Two concurrent friend requests for one pair: one canonical friendship row.
- Two concurrent invitation accept/decline attempts: one valid transition; no double membership.
- Event creation failure after event insert: transaction rolls back organizer membership and event together.
- Expense insertion with missing/duplicate/non-member shares or wrong total: entire transaction rolls back.
- Concurrent expense edits: stale version is rejected or safely serialized; no share sum drift.
- Duplicate webhook delivery: one state transition and one notification effect.
- Webhook with wrong amount/currency/recipient/provider reference: no payment state mutation.
- Outbox worker crash after delivery but before acknowledgement: retry is harmless through delivery idempotency key.
- Removed member cannot read event/expense data immediately after commit.
- A failed notification delivery never rolls back a successfully committed domain action.

## 6. Implementation gate

Before production use, translate these flows into database-specific migrations/functions, implement the worker and retry policy, add RLS/authorization policies, and run integration tests using at least two independent accounts. This document does not create database tables, deploy workers, or enable payment processing.