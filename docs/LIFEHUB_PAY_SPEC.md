# LifeHub Pay — Payment Requests & Settlement

**Status:** Architecture and product specification only. No payment provider is connected and no money is moved by the current prototype.

## Product principle

LifeHub Pay should make shared costs understandable and easy to settle without pretending that an in-app notification is a bank transfer. The app creates a request for a participant's share; a licensed payment provider handles the actual checkout and settlement.

## Recommended first payment journey

1. An event participant or organizer records an expense in integer minor units (for PLN, grosz).
2. LifeHub calculates each accepted participant's share and shows the calculation.
3. The person who paid the original bill can issue a payment request to another participant.
4. The recipient receives an in-app notification with the event, expense description, amount, currency, payer/payee identity and due date (if one was set).
5. The recipient opens the request and explicitly chooses **Pay now**.
6. The server checks authentication, event membership, request state, amount and currency, then creates a provider checkout session using a server-side secret.
7. The recipient completes checkout on the provider's secure payment UI. Apple Pay is displayed only when the provider, device, browser/app context, merchant setup and transaction support it. BLIK/card availability must be confirmed for the selected provider and account.
8. The provider sends a signed webhook to the server. The server verifies the signature, event ID, amount, currency, payment ID and idempotency before marking the request paid.
9. LifeHub updates the event ledger and notifies both parties. A browser redirect or client-side success screen is never sufficient proof of payment.

## Important product distinction

The initial use case is reimbursement between friends: one participant paid an external bill and asks others to repay their shares. This is not automatically the same as a marketplace checkout or pooled event wallet.

**Recommended MVP:** payment requests that direct the recipient to a provider-hosted checkout or an explicitly supported payment link. The funds should settle to the intended recipient through a provider-approved flow. LifeHub should not custody, pool, escrow, or redistribute user funds in its own account.

A later shared-wallet or split-payout model would require a platform/marketplace product, connected-account onboarding, identity/KYC checks, payout handling, refund/dispute operations, platform terms, and legal/compliance review. Do not implement this as a normal card charge followed by informal transfers.

## Payment request lifecycle

- `requested`: request exists; no payment has started.
- `checkout_pending`: the payer opened a provider checkout session.
- `processing`: provider reports the payment is processing.
- `paid`: verified provider event confirms settlement/payment success.
- `failed`: provider reports a terminal failure.
- `cancelled`: payer or payee cancelled before processing.
- `expired`: request expired before checkout/processing.
- `refunded`: provider confirms a refund.

Transitions are server-controlled. A user can never mark a request as paid by tapping a button. Refunds and disputes must be represented separately from ordinary cancellation.

## Data and security requirements

- Store amounts as integer minor units and currency as ISO 4217.
- Store provider name, provider payment ID, request ID, status timestamps and a minimal audit trail.
- Never store PAN, CVC, Apple Pay cryptograms, bank login details or raw payment credentials in LifeHub.
- Create checkout sessions only on the server; never expose secret API keys to the browser or repository.
- Verify webhook signatures against the raw request body.
- Enforce idempotency for checkout creation and webhook processing.
- Compare provider event amount, currency, payment ID and merchant/recipient context with the original immutable request.
- Handle duplicate, delayed, out-of-order, failed, refunded and disputed events.
- Use server-side authorization and database transactions for every state change.
- Rate-limit payment-request creation and notifications; prevent duplicate requests and amount tampering.
- Show a clear receipt/reference and a support/dispute path.
- Do not expose private financial details in push-notification previews.

## Event ledger summary rules

The domain helper groups requests by currency so PLN and EUR are never added together. It exposes separate totals for requested, checkout-pending, processing, paid, failed, cancelled, refunded and expired requests. The open balance includes only requested, checkout-pending and processing amounts; failed and expired amounts are surfaced separately for follow-up. A fully refunded request contributes zero net settlement. Partial refunds require separate immutable refund records and are not inferred from a request status.

## Product UX requirements

- Request screen: who is asking, what for, event, amount, currency, breakdown, status, due date, and **Pay now**.
- Checkout handoff: clearly identify the payment provider; offer only payment methods actually enabled for this transaction.
- Confirmation: show paid only after verified provider confirmation; show pending when confirmation is delayed.
- Event ledger: totals, paid/unpaid shares, payer, timestamps, refunds and adjustments.
- Accessibility: readable amounts, clear currency, screen-reader labels, no color-only status indicators.
- No pressure or deceptive urgency; allow users to inspect and dispute an expense before paying.

## Provider evaluation

Evaluate provider support for Poland, PLN, Apple Pay, BLIK, refunds, disputes, webhook reliability, hosted checkout, marketplace/reimbursement model, fees, onboarding/KYC, payout routing, settlement timing and contractual requirements. A provider supporting Apple Pay for ordinary merchant checkout does not necessarily support a friend-to-friend reimbursement or platform split-payout model.

Stripe Connect is one candidate for a later platform model, not an automatic choice. Its platform model includes connected-account onboarding and verification obligations; European verification requirements can change and must be reviewed before launch. The exact reimbursement use case and account eligibility must be confirmed with the provider before implementation.

## Release gates

### Pay 0 — Ledger and request UX
- Manual expenses and exact split calculations.
- Payment request records and in-app notifications.
- Clearly labelled unpaid/paid-by-report states if no provider is connected.
- No payment claims or card collection.

### Pay 1 — Provider proof of concept
- Confirm provider and approved business model.
- Hosted checkout in test mode.
- Signed webhook verification, idempotency and failure/refund handling.
- Automated integration tests with provider test events.
- Legal, privacy, security and operational review.

### Pay 2 — Limited live rollout
- Provider approval and production credentials stored only in deployment secrets.
- Clear user terms, privacy notices, support, refunds/disputes and incident handling.
- Limited pilot before wider availability.

## Explicit non-goals

No custodial wallet, escrow, automatic card charging, stored card credentials, peer-to-peer transfer claims, or payment initiation without the payer's explicit confirmation.
