# LifeHub — Backend API Contract (Provider-Neutral)

**Status:** Proposed contract for implementation after authentication/database provider selection. No routes in this document should be assumed to exist yet.

## 1. API conventions

- Base path: `/api/v1`.
- JSON request and response bodies; UTF-8.
- All protected routes require a valid server-verified session. Never accept `userId`, role, organizer identity, or payment status as proof of authority from the client.
- IDs are opaque UUIDs. Timestamps are ISO 8601 UTC strings. Calendar dates use `YYYY-MM-DD` plus an explicit IANA timezone where needed.
- Monetary amounts are integer minor units with an ISO 4217 currency code; never send floating-point amounts.
- Mutating requests accept an `Idempotency-Key` header where retries could duplicate a resource or side effect.
- Paginated collections use cursor pagination and bounded page sizes.
- Responses contain only fields the current user is authorized to see.
- Use generic authentication/recovery errors where detailed errors could enable account enumeration.

## 2. Standard response and error shape

Successful resource response:

    { "data": { "id": "..." } }

Paginated response:

    { "data": [], "page": { "nextCursor": null } }

Error response:

    { "error": { "code": "FORBIDDEN", "message": "You cannot perform this action.", "requestId": "..." } }

Recommended status mapping: `400` invalid input, `401` no valid session, `403` authenticated but not allowed, `404` resource absent or intentionally concealed, `409` state/concurrency conflict, `413` payload too large, `422` domain validation failure, `429` rate limit, `500` unexpected server error. Never return stack traces or provider secrets.

## 3. Identity (provider adapter boundary)

| Method | Route | Purpose |
|---|---|---|
| GET | `/auth/session` | Return minimal current-user session/profile summary |
| POST | `/auth/sign-out` | Revoke current session through selected provider |
| GET | `/me` | Read current user's profile |
| PATCH | `/me` | Update allowed profile fields (display name, timezone, avatar reference) |
| GET | `/users/lookup?username=...` | Exact username lookup; public fields only, rate-limited |

Sign-up, sign-in, email verification, password reset, and MFA UI should be delegated to the selected maintained auth provider. Do not invent a local password API before provider selection.

## 4. Friendships

| Method | Route | Purpose |
|---|---|---|
| GET | `/friends` | List accepted friends only |
| GET | `/friend-requests?direction=incoming` | List current user's incoming pending requests |
| POST | `/friend-requests` | Create request to a target user ID resolved from exact username lookup |
| POST | `/friend-requests/{requestId}/accept` | Accept only if current user is the recipient |
| POST | `/friend-requests/{requestId}/decline` | Decline only if current user is the recipient |
| POST | `/friend-requests/{requestId}/cancel` | Cancel only if current user is the requester |
| DELETE | `/friends/{friendUserId}` | Remove accepted relationship |
| POST | `/blocks/{userId}` | Block user and prevent future invitations |
| DELETE | `/blocks/{userId}` | Unblock user; does not automatically recreate friendship |
| POST | `/friend-invite-links` | Create expiring revocable invite link; return raw token once only |
| DELETE | `/friend-invite-links/{linkId}` | Revoke invite link |
| POST | `/friend-invite-links/redeem` | Redeem one-time token atomically |

Concurrency rule: canonical user-pair uniqueness is enforced in the database. Duplicate concurrent requests return the existing pending relationship or a stable conflict response; they must never create two relationships.

## 5. Shared events

| Method | Route | Purpose |
|---|---|---|
| GET | `/events` | List events visible to current user (owned + accepted memberships) |
| POST | `/events` | Create event and organizer membership in one transaction |
| GET | `/events/{eventId}` | Read event only as organizer/accepted member |
| PATCH | `/events/{eventId}` | Update permitted fields after role check |
| POST | `/events/{eventId}/invitations` | Invite accepted friend; reject blocked/non-friend targets per product policy |
| POST | `/events/{eventId}/invitations/{invitationId}/accept` | Accept invitation addressed to current user |
| POST | `/events/{eventId}/invitations/{invitationId}/decline` | Decline invitation addressed to current user |
| DELETE | `/events/{eventId}/members/{userId}` | Organizer removes member; enforce policy and preserve audit history |
| POST | `/events/{eventId}/leave` | Participant leaves; organizer must transfer ownership or cancel event |
| POST | `/events/{eventId}/cancel` | Organizer cancels event |

Creating an event and its organizer membership must be atomic. Invitation acceptance and member creation/update must be atomic. Re-check current relationship/block state and event permission inside the write transaction.

## 6. Shared expenses

| Method | Route | Purpose |
|---|---|---|
| GET | `/events/{eventId}/expenses` | List expenses and allocations for accepted members |
| POST | `/events/{eventId}/expenses` | Create expense and all shares in one transaction |
| PATCH | `/events/{eventId}/expenses/{expenseId}` | Edit only if creator/organizer policy allows; recalculate and replace shares atomically |
| DELETE | `/events/{eventId}/expenses/{expenseId}` | Soft-delete or void with audit trail; never silently erase a settled record |
| GET | `/events/{eventId}/ledger` | Return currency-separated totals and per-person balances |

Request example:

    {
      "description": "Dinner",
      "payerId": "...",
      "amountMinor": 12500,
      "currency": "PLN",
      "shares": [
        { "participantId": "...", "amountMinor": 6250 },
        { "participantId": "...", "amountMinor": 6250 }
      ]
    }

Server validates that payer and every participant are accepted event members, the currency matches the event policy, every share is positive, participant IDs are unique, and the sum equals `amountMinor` exactly. Client-calculated shares are treated as proposed input and validated again server-side.

## 7. Payment request boundary (future; disabled until provider approval)

| Method | Route | Purpose |
|---|---|---|
| POST | `/payment-requests` | Create reimbursement request from a validated expense share |
| GET | `/payment-requests` | List requests where current user is debtor or recipient |
| GET | `/payment-requests/{requestId}` | Read request only as debtor or recipient |
| POST | `/payment-requests/{requestId}/checkout` | Server creates provider checkout session after revalidation |
| POST | `/webhooks/{provider}` | Verify raw-body signature, deduplicate provider event, update state transactionally |
| POST | `/payment-requests/{requestId}/cancel` | Cancel only when state/provider rules permit |

Checkout creation must use a stable idempotency key and immutable request amount, currency, debtor, recipient, and provider context. The webhook handler verifies signature, provider event ID, payment ID, amount, currency, and recipient context before state changes. A client redirect never marks a request paid. This API remains unavailable until provider model, legal/compliance obligations, and credentials are approved.

## 8. Notifications

| Method | Route | Purpose |
|---|---|---|
| GET | `/notifications` | List current user's notifications |
| POST | `/notifications/{notificationId}/read` | Mark own notification read |
| POST | `/notifications/read-all` | Mark all own notifications read |

Notifications are created through a transactional outbox after the underlying operation commits. Delivery is retryable and deduplicated. A notification never grants access to the resource it references.

## 9. Authorization and transaction checklist

For every route, tests must prove:
- Missing session cannot read or mutate private data.
- A different authenticated account cannot read or mutate another user's resource by swapping IDs.
- Membership/relationship state is rechecked at operation time, not trusted from a prior page load.
- State transitions enforce actor, current state, and allowed transition.
- Concurrent retries do not duplicate requests, memberships, shares, notifications, or payment effects.
- Sensitive writes and audit/outbox records commit atomically.
- Errors do not reveal whether a private resource exists when existence itself is sensitive.

## 10. Versioning and implementation order

Implement in this order after provider selection: session/profile adapter; friends; shared events; expenses/ledger; notifications; payment provider adapter only after separate approval. Keep the domain helpers provider-independent and map their validated outputs into repository transactions. Do not expose a route until its authorization and integration tests exist.