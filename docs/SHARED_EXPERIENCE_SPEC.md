# LifeHub — Friends, Shared Events & Expenses

**Status:** Product and technical specification. This describes the approved direction; it is not a claim that accounts, invitations, shared events, or payments are already available.

## 1. Product goal

Let people plan together without duplicating work. A shared event is one canonical record with a participant list and explicit permissions. Every accepted participant sees the same event in their own calendar.

The first release focuses on collaboration and transparent expense tracking. It does not move money or collect payment credentials.

## 2. Core journeys

### Friends
1. A signed-in user searches by exact username or shares a private invite link.
2. The recipient reviews the request and accepts or declines it.
3. Only accepted relationships appear as friends.
4. Either person can remove the relationship or block the other.
5. Pending, accepted, declined, cancelled, and blocked states are explicit and server-validated.

Do not expose email addresses or phone numbers in search results. Rate-limit search and invitation endpoints. Invite links must be revocable, unguessable, expiring, and single-use or tightly scoped.

### Shared events
1. An organizer creates an event with title, description, start/end, timezone, optional location, and visibility.
2. The organizer invites existing friends.
3. Invitees see a pending invitation and must accept before the event enters their shared calendar.
4. Participants see the same event and updates. Changes produce an in-app notification.
5. The organizer can cancel the event and manage participants. Editing is controlled by an explicit role, enforced on the server.

### Shared expenses
1. An organizer optionally enables an event budget and chooses a currency.
2. Expenses are entered manually in integer minor units (for example, grosz), never floating-point amounts.
3. Each expense has a payer, description, amount, and explicit allocation to participants.
4. Allocations must sum exactly to the expense total. Any rounding remainder is assigned deterministically and shown transparently.
5. Each participant sees their share and a self-reported state such as unpaid, marked paid, or confirmed by payer.
6. A status is a record of what users report; it is not proof of bank settlement.

**Out of scope for the first release:** card collection, bank credentials, escrow, money transfer, automatic payment confirmation, or any claim that LifeHub has processed a payment. A real payment provider requires a separate legal, security, fraud, refund, and compliance review.

## 3. Roles and permissions

| Capability | Organizer | Participant |
| --- | --- | --- |
| View event and participants | Yes | Yes, while accepted |
| Edit event details | Yes | Only if explicitly granted |
| Invite/remove participants | Yes | No |
| Leave event | Yes, after transferring ownership to an accepted participant or cancelling the event | Yes |
| Add expense | Yes | If enabled by organizer |
| Edit own expense | Yes | Yes, own expense only |
| Confirm a payment report | Payer / authorized organizer | Can mark own share as paid |
| Cancel event | Yes | No |

Every permission is enforced by server-side authorization on every read and write. Hiding a button is not authorization.

## 4. Domain model

Recommended relational entities:

- users: stable identity, public username, display name, avatar reference, timezone.
- friendships: canonical user pair, status, requested_by, timestamps. Enforce one relationship per unordered pair.
- friend_invites: token hash, inviter, expiry, revoked/used timestamps; never store raw invite tokens.
- events: owner, title, description, start/end timestamps, IANA timezone, optional location, status, currency, timestamps.
- event_members: event, user, role, invitation status, permission flags, joined/left timestamps. Unique event/user pair.
- expenses: event, creator, payer, description, amount_minor, currency, timestamps.
- expense_shares: expense, user, amount_minor, payment_report_status, status timestamps. Unique expense/user pair.
- notifications: recipient, type, resource reference, read timestamp, created timestamp.
- audit_events: actor, action, resource type/id, timestamp, minimal metadata for sensitive changes.

Use foreign keys, unique constraints, indexes for recipient/status/date queries, and database transactions for multi-row operations. Store timestamps in UTC and preserve the event's IANA timezone. Currency is an ISO 4217 code. Validate amount bounds and use integer minor units.

## 5. Authorization and privacy

- A user can only read their own private profile fields.
- Friendship visibility is limited to the two users in the relationship.
- Only accepted participants can read an event and its participant/expense data.
- Pending invitees receive only the minimum event preview needed to decide whether to accept.
- A removed or departed participant loses access immediately, including to subsequent updates.
- Friendship and event membership are separate: removing a friend must not silently rewrite past event records.
- Blocked users cannot send new friend requests or event invitations to the blocker.
- Do not leak event titles, attendee lists, location, or expense details through public URLs, search, logs, or notification previews.
- Provide export and deletion behavior for friendship, event, expense, and notification data.
- Record sensitive membership and permission changes in an audit trail.

## 6. Notifications

Start with in-app notifications for friend requests, accepted requests, event invitations, event changes, cancellations, and expense status changes. Deduplicate repeated events, allow read/unread state, and later add user-controlled email/push delivery and quiet hours.

## 7. Release sequence and acceptance criteria

### Release A — Identity foundation
- Select a maintained authentication provider after evaluation.
- Account recovery, session handling, username uniqueness, and account deletion.
- Persistent database and migrations.
- Server-side authorization tests and rate limits.
- No secrets or provider credentials committed to the repository.

### Release B — Friends
- Search by exact username; send, accept, decline, and cancel requests.
- Friend list, remove, block, unblock, and invitation abuse controls.
- Duplicate/concurrent request handling and privacy tests.

### Release C — Shared events
- Organizer departure must be explicit: transfer ownership to an accepted participant or cancel the event; never leave a scheduled event without an accountable organizer.
- Create, invite, accept/decline, update, cancel, leave, and remove participants.
- Shared calendar queries scoped to accepted membership.
- Role/permission checks and in-app notifications.
- Timezone and daylight-saving boundary tests.

### Release D — Shared expenses
- Event currency and manually entered expenses.
- Equal and custom splits with exact minor-unit reconciliation.
- Participant-level share and self-reported payment states.
- Audit history and tests for unauthorized access and rounding.

## 8. Payment requests (future, separate release)

Shared expense tracking and actual money movement are separate capabilities. The first release may record who paid and who owes what, but must not claim a bank settlement from a self-reported status. A later payment-request flow is specified in [LIFEHUB_PAY_SPEC.md](./LIFEHUB_PAY_SPEC.md): a payer explicitly starts checkout, the provider processes the payment, and only a verified server-side provider webhook can mark it paid. No card/bank credentials are stored by LifeHub. A pooled wallet or split-payout marketplace is explicitly out of scope until provider eligibility, onboarding/KYC, legal, compliance, refunds, disputes and payout responsibilities are reviewed.

## 9. Required quality gates

- Unit tests for domain rules, date/time handling, money allocation, and state transitions.
- Integration tests for every authorization boundary and concurrent invitation behavior.
- End-to-end tests for two separate user accounts in independent browser contexts.
- Security review for IDOR, enumeration, CSRF/session handling, rate limits, and invite-token leakage.
- Accessibility and responsive testing on mobile and desktop.
- Explicit empty, loading, error, pending, accepted, and revoked states.
- No seeded sample friends or fake payment statuses presented as real user data.

## 10. Decisions deliberately left open

Authentication provider, database host, deployment region, email/push provider, and any payment provider remain undecided. Compare pricing, data-processing terms, regional availability, export/deletion support, and security model before choosing. Do not introduce payment integration as part of the initial collaboration MVP.
