import test from "node:test";
import assert from "node:assert/strict";
import { createPaymentRequest, summarizePaymentRequests, transitionPaymentRequest } from "./payment-request-utils.mjs";

const base = () => createPaymentRequest({
  requestId: "req-1",
  eventId: "event-1",
  payerId: "bob",
  payeeId: "alice",
  amountMinor: 12500,
  currency: "PLN",
  description: "Weekend accommodation",
  now: 100,
});

test("creates a valid request without creating a charge or storing payment credentials", () => {
  assert.deepEqual(base(), {
    requestId: "req-1",
    eventId: "event-1",
    payerId: "bob",
    payeeId: "alice",
    amountMinor: 12500,
    currency: "PLN",
    description: "Weekend accommodation",
    status: "requested",
    provider: null,
    providerPaymentId: null,
    createdAt: 100,
    updatedAt: 100,
    paidAt: null,
    refundedAt: null,
  });
});

test("rejects malformed amounts, identities, currencies and descriptions", () => {
  assert.equal(createPaymentRequest({ ...base(), payerId: "alice" }), null);
  assert.equal(createPaymentRequest({ requestId: "x", eventId: "e", payerId: "a", payeeId: "a", amountMinor: 100, currency: "PLN", description: "x", now: 1 }), null);
  assert.equal(createPaymentRequest({ requestId: "x", eventId: "e", payerId: "a", payeeId: "b", amountMinor: 1.5, currency: "PLN", description: "x", now: 1 }), null);
  assert.equal(createPaymentRequest({ requestId: "x", eventId: "e", payerId: "a", payeeId: "b", amountMinor: 100, currency: "pln", description: "x", now: 1 }), null);
});

test("only the payer can start checkout and either party can cancel before processing", () => {
  const request = base();
  assert.equal(transitionPaymentRequest(request, "start_checkout", "alice", 110), null);
  const checkout = transitionPaymentRequest(request, "start_checkout", "bob", 110);
  assert.equal(checkout.status, "checkout_pending");
  assert.equal(transitionPaymentRequest(checkout, "cancel", "mallory", 120), null);
  assert.equal(transitionPaymentRequest(checkout, "cancel", "bob", 120).status, "cancelled");
  assert.equal(transitionPaymentRequest(request, "cancel", "alice", 110).status, "cancelled");
});

test("client-side or unverified events can never mark a request paid", () => {
  const checkout = transitionPaymentRequest(base(), "start_checkout", "bob", 110);
  assert.equal(transitionPaymentRequest(checkout, "mark_paid", "bob", 120), null);
  assert.equal(transitionPaymentRequest(checkout, "mark_paid", "bob", 120, {
    providerEventVerified: false, provider: "provider", providerPaymentId: "pay-1",
  }), null);
});

test("only verified provider events can move checkout to processing and paid", () => {
  const checkout = transitionPaymentRequest(base(), "start_checkout", "bob", 110);
  const verified = { providerEventVerified: true, provider: "provider", providerPaymentId: "pay-1" };
  const processing = transitionPaymentRequest(checkout, "mark_processing", "system", 120, verified);
  assert.equal(processing.status, "processing");
  const paid = transitionPaymentRequest(processing, "mark_paid", "system", 130, verified);
  assert.equal(paid.status, "paid");
  assert.equal(paid.paidAt, 130);
  assert.equal(transitionPaymentRequest(paid, "mark_paid", "system", 140, verified), null);
});

test("provider identity cannot be swapped and refunds require a verified event", () => {
  const checkout = transitionPaymentRequest(base(), "start_checkout", "bob", 110);
  const verified = { providerEventVerified: true, provider: "provider", providerPaymentId: "pay-1" };
  const paid = transitionPaymentRequest(checkout, "mark_paid", "system", 120, verified);
  assert.equal(transitionPaymentRequest(paid, "mark_refunded", "system", 130), null);
  const refunded = transitionPaymentRequest(paid, "mark_refunded", "system", 130, verified);
  assert.equal(refunded.status, "refunded");
  assert.equal(refunded.refundedAt, 130);
  assert.equal(transitionPaymentRequest(paid, "mark_refunded", "system", 130, {
    ...verified, providerPaymentId: "different-payment",
  }), null);
});

test("rejects out-of-order timestamps and invalid transitions", () => {
  const request = base();
  assert.equal(transitionPaymentRequest(request, "start_checkout", "bob", 99), null);
  assert.equal(transitionPaymentRequest(request, "mark_paid", "system", 110, {
    providerEventVerified: true, provider: "provider", providerPaymentId: "pay-1",
  }), null);
});

test("summarizes balances by currency without combining currencies", () => {
  const requested = base();
  const paid = {
    ...requested, requestId: "req-2", status: "paid", paidAt: 120,
  };
  const failed = {
    ...requested, requestId: "req-3", status: "failed",
  };
  const refunded = {
    ...requested, requestId: "req-4", currency: "EUR", status: "refunded", paidAt: 120, refundedAt: 130,
  };
  assert.deepEqual(summarizePaymentRequests([requested, paid, failed, refunded]), {
    PLN: {
      requestCount: 3,
      requestedMinor: 12500,
      checkoutPendingMinor: 0,
      processingMinor: 0,
      paidMinor: 12500,
      failedMinor: 12500,
      cancelledMinor: 0,
      refundedMinor: 0,
      expiredMinor: 0,
      openBalanceMinor: 12500,
      needsAttentionMinor: 12500,
      netSettledMinor: 12500,
    },
    EUR: {
      requestCount: 1,
      requestedMinor: 0,
      checkoutPendingMinor: 0,
      processingMinor: 0,
      paidMinor: 0,
      failedMinor: 0,
      cancelledMinor: 0,
      refundedMinor: 12500,
      expiredMinor: 0,
      openBalanceMinor: 0,
      needsAttentionMinor: 0,
      netSettledMinor: 0,
    },
  });
});

test("rejects malformed summaries and unsafe aggregate totals", () => {
  assert.equal(summarizePaymentRequests(null), null);
  assert.equal(summarizePaymentRequests([{ ...base(), status: "unknown" }]), null);
  assert.equal(summarizePaymentRequests([
    { ...base(), amountMinor: Number.MAX_SAFE_INTEGER },
    { ...base(), requestId: "req-2", amountMinor: 1 },
  ]), null);
});

test("rejects malformed transition options and inconsistent settled timestamps", () => {
  const request = base();
  assert.equal(transitionPaymentRequest(request, "start_checkout", "bob", 110, null), null);
  assert.equal(transitionPaymentRequest({ ...request, status: "paid" }, "start_checkout", "bob", 110), null);
  assert.equal(transitionPaymentRequest(request, "start_checkout", "", 110), null);
});

test("rejects inconsistent provider references and settlement timestamps", () => {
  const request = base();
  assert.equal(transitionPaymentRequest({
    ...request, provider: "provider", providerPaymentId: null,
  }, "start_checkout", "bob", 110), null);
  assert.equal(transitionPaymentRequest({
    ...request, paidAt: 105,
  }, "start_checkout", "bob", 110), null);
  assert.equal(transitionPaymentRequest({
    ...request, status: "refunded", paidAt: 120, refundedAt: 110,
    provider: "provider", providerPaymentId: "pay-1",
  }, "start_checkout", "bob", 130), null);
});
