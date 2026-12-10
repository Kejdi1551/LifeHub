# LifeHub — Authentication & Security Threat Model

**Status:** Provider-neutral design and release checklist. This is not a security certification or evidence that production controls are already deployed.

## 1. Security objectives

- A user can access only their own private profile and resources they are currently authorized to see.
- Shared resources are visible only to accepted members, with a minimal invitation preview for pending invitees.
- A removed, blocked, or departed user loses future access immediately.
- No client-controlled value can grant privileges, confirm a payment, or bypass ownership checks.
- Sensitive operations are auditable without logging passwords, tokens, payment credentials, or unnecessary personal content.

## 2. Trust boundaries

1. **Browser / installed PWA:** untrusted. All inputs, IDs, timestamps, role names, amounts, and return URLs can be modified.
2. **Application server:** trusted enforcement point for session validation, authorization, validation, rate limits, and business transactions.
3. **Database:** persistent source of truth. Constraints protect invariants; row-level security is defense in depth, not a substitute for server authorization.
4. **Email / notification delivery:** external and potentially delayed or duplicated. Messages contain minimal data and never act as authorization proof.
5. **Payment provider:** external authority for payment outcomes. Only verified provider events can establish provider-confirmed payment state.
6. **Deployment / secrets platform:** trusted boundary for signing keys, database credentials, provider secrets, and webhook secrets.

## 3. Threat register and required mitigations

| Threat | Example | Required controls |
|---|---|---|
| Account takeover | Credential stuffing or stolen session | Maintained auth provider, MFA option, rate limits, secure recovery, session revocation |
| IDOR / broken object authorization | Changing event ID in a request | Server checks ownership/current accepted membership on every read and write; negative tests across two accounts |
| Username enumeration | Scraping registered users | Exact-match lookup, minimal public fields, throttling, abuse monitoring, generic error responses where appropriate |
| Invitation abuse | Spam, replay, leaked invite URL | High-entropy tokens, store only token hash, expiry, revocation, one-time redemption in transaction, rate limits |
| Block bypass | Blocked user invites through another flow | Central relationship/block check in every friend and event invitation path |
| Privilege escalation | Client submits organizer role | Ignore client role claims; derive permissions from server-owned membership records |
| Stale membership | Removed member reuses old link/session | Re-check membership on every request; revoke access immediately; no long-lived authorization cached in client |
| Cross-event leakage | Expense ID used with another event | Composite foreign keys and server scope checks tying expense, share, event, and participant |
| Amount tampering | Client edits a share before checkout | Immutable server-side request amount/currency; recompute against ledger before checkout and webhook settlement |
| Webhook spoof/replay | Forged or duplicated payment event | Verify signature on raw body, timestamp/replay window where supported, unique provider event ID, idempotent transaction |
| Payment state forgery | Browser redirect says “success” | Redirect is informational only; verified server-side provider event is authoritative |
| Secret exposure | Service key in frontend or Git | Deployment secret store, server-only access, gitignore, secret scanning, rotation procedure |
| CSRF / session abuse | Cross-site state-changing request | Secure HTTP-only SameSite cookies, origin/CSRF controls appropriate to auth flow, no state changes via GET |
| XSS | User content rendered as HTML | Output escaping, safe markdown policy, restrictive CSP, avoid unsafe HTML injection |
| Data overexposure | Private details in logs/push previews | Data minimization, redaction, short retention, generic notification previews |
| Denial of service | Signup, search, invite, or webhook flood | Per-IP/account limits, payload limits, bounded work, provider webhook retry-safe processing |
| Account deletion gaps | Orphaned event/payment data | Document retention and deletion rules; preserve only legally required records; pseudonymize where needed |

## 4. Authorization rules (must be tested server-side)

- **Profile:** a user reads and edits private fields only on their own profile. Public username search returns only username/display name/avatar fields intentionally designated public.
- **Friendship:** only the two endpoints can inspect a relationship. Only the intended recipient accepts/declines. Either endpoint may remove; block takes precedence over pending invitations and new contact.
- **Invite links:** redemption is atomic. Expired, revoked, used, self-redeemed, or blocked-context links fail without revealing private account data.
- **Events:** organizer and accepted members can read full event data. Pending invitees see only a deliberately limited preview. Only organizer or explicitly permissioned roles can mutate.
- **Expenses:** accepted event members can read event expenses. Only authorized members can create/edit; edits are limited to creator/organizer policy. Shares must reconcile exactly with the expense amount.
- **Payment requests:** only the debtor and recipient can read the request. Checkout creation is server-only. State transitions from provider events are server-only.
- **Notifications:** recipient only. Notification payloads do not grant access to the referenced resource.
- **Audit:** not client-readable or client-writable.

## 5. Session and authentication baseline

- Use a maintained authentication provider; do not build password hashing, reset tokens, or session cryptography from scratch.
- Use secure, HTTP-only, SameSite cookies for browser sessions, with TLS in production.
- Use short-lived access credentials and provider-supported refresh/session rotation.
- Validate the session on the server for every protected request; do not trust user IDs supplied by the browser.
- Account recovery must not disclose whether an email/username exists.
- Provide sign-out of current session and revoke-all-sessions/account-compromise recovery.
- Do not store access tokens in localStorage when a secure cookie-based flow is available.
- Add MFA support when supported by the selected provider; require stronger verification for sensitive account changes.

## 6. Database and transaction requirements

- Use least-privilege database roles. Never ship a service-role key to the browser.
- Apply provider-specific RLS policies before exposing direct database access to clients.
- Prefer server-mediated mutations for friendships, membership, expense allocation, and payment state.
- Make multi-row operations atomic: accept invitation + create membership; create expense + shares; create payment request; process webhook + update ledger + enqueue notification.
- Use unique constraints and idempotency keys to make retries safe.
- Re-check authorization inside the same transaction that performs sensitive writes to avoid time-of-check/time-of-use races.
- Use an outbox/job pattern for notifications so a committed action is not lost when delivery fails.
- Keep provider event payloads only as long as needed; redact or avoid storing sensitive fields.

## 7. Required test plan before beta

### Two-account authorization matrix
Create two independent accounts (A and B), plus a third unrelated account (C). Verify:
- A cannot read B's private profile, pending invitations, private events, expenses, payment requests, or notifications.
- C cannot read an event shared only with A and B.
- B loses access immediately after removal/leave; an old browser tab and stale URL do not restore access.
- Block prevents new friend requests and event invitations in both directions as specified.
- A cannot accept an invitation addressed to B or mutate B's event.
- A cannot mark a payment request paid by changing a client payload or success URL.

### Abuse and concurrency
- Concurrent duplicate friend requests produce one canonical relationship.
- Concurrent invite redemption allows at most one successful use.
- Duplicate and out-of-order webhooks do not double-settle or regress state.
- Replayed checkout requests do not create multiple active provider sessions.
- Invalid, oversized, malformed, and boundary-value inputs fail safely.
- Rate limits cover username search, signup/recovery, invitations, expense creation, checkout, and webhook processing.

### Operational readiness
- Secret scanning and dependency audit run in CI.
- Logs redact session tokens, invite tokens, payment details, and private message content.
- Backups are encrypted and restoration is rehearsed.
- Incident response includes session revocation, provider key rotation, user notification assessment, and evidence preservation.
- Privacy notices, retention, export, and deletion behavior are reviewed before public beta.

## 8. Go-live gates

Do not launch social collaboration to real users until:
1. Provider and hosting choices are approved and configured.
2. Authentication, recovery, session revocation, and server-side authorization are implemented.
3. Database migrations and RLS policies are reviewed and tested.
4. Two-account integration and end-to-end authorization tests pass.
5. Rate limits, monitoring, backups, incident response, and privacy disclosures exist.
6. A security review has addressed all high-severity findings.

Do not launch LifeHub Pay live until a provider confirms the proposed reimbursement model is permitted, test-mode webhooks and idempotency pass, and legal/compliance/support/refund obligations are reviewed.