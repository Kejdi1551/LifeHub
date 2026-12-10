const MAX_ID_LENGTH = 128;

function isValidId(value) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= MAX_ID_LENGTH;
}

function isValidTimestamp(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

/**
 * Create a payment request record, not a payment or a charge.
 * Persist it server-side only after authenticating both parties and checking
 * that the payer is an accepted participant in the event.
 */
export function createPaymentRequest({
  requestId,
  eventId,
  payerId,
  payeeId,
  amountMinor,
  currency,
  description,
  now = Date.now(),
}) {
  if (
    !isValidId(requestId) ||
    !isValidId(eventId) ||
    !isValidId(payerId) ||
    !isValidId(payeeId) ||
    payerId === payeeId ||
    !Number.isSafeInteger(amountMinor) ||
    amountMinor <= 0 ||
    typeof currency !== "string" ||
    !/^[A-Z]{3}$/.test(currency) ||
    typeof description !== "string" ||
    description.trim().length === 0 ||
    description.length > 160 ||
    !isValidTimestamp(now)
  ) return null;

  return {
    requestId,
    eventId,
    payerId,
    payeeId,
    amountMinor,
    currency,
    description: description.trim(),
    status: "requested",
    provider: null,
    providerPaymentId: null,
    createdAt: now,
    updatedAt: now,
    paidAt: null,
    refundedAt: null,
  };
}

/**
 * Pure domain state transition. A verified provider webhook is mandatory
 * for processing/paid/failed/refunded transitions. The server must verify
 * webhook signatures, event ownership, amount, currency and idempotency
 * before calling this helper.
 */
export function transitionPaymentRequest(
  request,
  action,
  actorId,
  now = Date.now(),
  options = {},
) {
  const {
    providerEventVerified = false,
    provider = null,
    providerPaymentId = null,
  } = options && typeof options === "object" && !Array.isArray(options) ? options : {};

  if (
    !options || typeof options !== "object" || Array.isArray(options) ||
    !isValidId(actorId) ||
    !request ||
    !isValidId(request.requestId) ||
    !isValidId(request.eventId) ||
    !isValidId(request.payerId) ||
    !isValidId(request.payeeId) ||
    request.payerId === request.payeeId ||
    !Number.isSafeInteger(request.amountMinor) ||
    request.amountMinor <= 0 ||
    typeof request.currency !== "string" ||
    !/^[A-Z]{3}$/.test(request.currency) ||
    !["requested", "checkout_pending", "processing", "paid", "failed", "cancelled", "refunded", "expired"].includes(request.status) ||
    !isValidTimestamp(request.createdAt) ||
    !isValidTimestamp(request.updatedAt) ||
    !(request.paidAt === null || request.paidAt === undefined || isValidTimestamp(request.paidAt)) ||
    !(request.refundedAt === null || request.refundedAt === undefined || isValidTimestamp(request.refundedAt)) ||
    !(
      (request.provider === null || request.provider === undefined) &&
      (request.providerPaymentId === null || request.providerPaymentId === undefined)
    ) && !(isValidId(request.provider) && isValidId(request.providerPaymentId)) ||
    (request.status === "paid" && (!isValidTimestamp(request.paidAt) || request.refundedAt != null)) ||
    (request.status === "refunded" && (
      !isValidTimestamp(request.paidAt) ||
      !isValidTimestamp(request.refundedAt) ||
      request.refundedAt < request.paidAt ||
      !isValidId(request.provider) ||
      !isValidId(request.providerPaymentId)
    )) ||
    (!["paid", "refunded"].includes(request.status) && request.paidAt != null) ||
    (request.status !== "refunded" && request.refundedAt != null) ||
    (["processing", "paid", "failed", "refunded"].includes(request.status) &&
      (!isValidId(request.provider) || !isValidId(request.providerPaymentId))) ||
    !isValidTimestamp(now) ||
    now < request.updatedAt
  ) return null;

  let status = request.status;
  let paidAt = request.paidAt ?? null;
  let refundedAt = request.refundedAt ?? null;
  let nextProvider = request.provider ?? null;
  let nextProviderPaymentId = request.providerPaymentId ?? null;

  if (action === "start_checkout" && status === "requested" && actorId === request.payerId) {
    status = "checkout_pending";
  } else if (action === "cancel" && ["requested", "checkout_pending"].includes(status) &&
    [request.payerId, request.payeeId].includes(actorId)) {
    status = "cancelled";
  } else if (action === "expire" && ["requested", "checkout_pending"].includes(status) &&
    actorId === request.payeeId) {
    status = "expired";
  } else if (
    ["mark_processing", "mark_paid", "mark_failed", "mark_refunded"].includes(action) &&
    providerEventVerified === true &&
    isValidId(provider) &&
    isValidId(providerPaymentId) &&
    (nextProvider === null || nextProvider === provider) &&
    (nextProviderPaymentId === null || nextProviderPaymentId === providerPaymentId)
  ) {
    nextProvider = provider;
    nextProviderPaymentId = providerPaymentId;

    if (action === "mark_processing" && status === "checkout_pending") {
      status = "processing";
    } else if (action === "mark_paid" && ["checkout_pending", "processing"].includes(status)) {
      status = "paid";
      paidAt = now;
    } else if (action === "mark_failed" && ["checkout_pending", "processing"].includes(status)) {
      status = "failed";
    } else if (action === "mark_refunded" && status === "paid") {
      status = "refunded";
      refundedAt = now;
    } else {
      return null;
    }
  } else {
    return null;
  }

  return {
    ...request,
    status,
    provider: nextProvider,
    providerPaymentId: nextProviderPaymentId,
    updatedAt: now,
    paidAt,
    refundedAt,
  };
}

/**
 * Summarize requests without mixing currencies or treating a redirect/report
 * as a completed payment. Invalid input rejects the whole summary.
 */
export function summarizePaymentRequests(requests) {
  const validStatuses = ["requested", "checkout_pending", "processing", "paid", "failed", "cancelled", "refunded", "expired"];
  if (!Array.isArray(requests)) return null;

  const summaries = {};

  for (const request of requests) {
    if (
      !request ||
      !isValidId(request.requestId) ||
      !isValidId(request.eventId) ||
      !isValidId(request.payerId) ||
      !isValidId(request.payeeId) ||
      request.payerId === request.payeeId ||
      !Number.isSafeInteger(request.amountMinor) ||
      request.amountMinor <= 0 ||
      typeof request.currency !== "string" ||
      !/^[A-Z]{3}$/.test(request.currency) ||
      !validStatuses.includes(request.status)
    ) return null;

    const currency = request.currency;
    if (!summaries[currency]) {
      summaries[currency] = {
        requestCount: 0,
        requestedMinor: 0,
        checkoutPendingMinor: 0,
        processingMinor: 0,
        paidMinor: 0,
        failedMinor: 0,
        cancelledMinor: 0,
        refundedMinor: 0,
        expiredMinor: 0,
        openBalanceMinor: 0,
        needsAttentionMinor: 0,
        netSettledMinor: 0,
      };
    }

    const summary = summaries[currency];
    summary.requestCount += 1;
    const field = {
      requested: "requestedMinor",
      checkout_pending: "checkoutPendingMinor",
      processing: "processingMinor",
      paid: "paidMinor",
      failed: "failedMinor",
      cancelled: "cancelledMinor",
      refunded: "refundedMinor",
      expired: "expiredMinor",
    }[request.status];

    summary[field] += request.amountMinor;
    if (!Number.isSafeInteger(summary[field])) return null;

    if (["requested", "checkout_pending", "processing"].includes(request.status)) {
      summary.openBalanceMinor += request.amountMinor;
    } else if (["failed", "expired"].includes(request.status)) {
      summary.needsAttentionMinor += request.amountMinor;
    }

    // A fully refunded request has zero net settlement. Partial refunds need
    // separate immutable refund records and are intentionally not inferred here.
    if (request.status === "paid") summary.netSettledMinor += request.amountMinor;

    if (
      !Number.isSafeInteger(summary.openBalanceMinor) ||
      !Number.isSafeInteger(summary.needsAttentionMinor) ||
      !Number.isSafeInteger(summary.netSettledMinor)
    ) return null;
  }

  return summaries;
}
