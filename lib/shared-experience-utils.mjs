const MAX_ID_LENGTH = 128;

function isValidId(value) {
  return typeof value === "string" && value.trim().length > 0 && value.length <= MAX_ID_LENGTH;
}

function isValidTimestamp(value) {
  return Number.isSafeInteger(value) && value >= 0;
}

/**
 * Create a pending friend request. The caller must still authenticate the
 * requester and enforce uniqueness/rate limits in the persistent data layer.
 */
export function createFriendRequest({ requesterId, recipientId, now = Date.now() }) {
  if (
    !isValidId(requesterId) ||
    !isValidId(recipientId) ||
    requesterId === recipientId ||
    !isValidTimestamp(now)
  ) return null;

  return {
    requesterId,
    recipientId,
    status: "pending",
    blockedBy: null,
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Apply a domain transition to a friendship record.
 * Returns null when the action is invalid for this actor or current state.
 * Authorization must also be enforced by the server on every database call.
 */
export function transitionFriendship(friendship, action, actorId, now = Date.now()) {
  if (
    !friendship ||
    !isValidId(friendship.requesterId) ||
    !isValidId(friendship.recipientId) ||
    friendship.requesterId === friendship.recipientId ||
    !["pending", "accepted", "declined", "cancelled", "removed", "blocked"].includes(friendship.status) ||
    !isValidId(actorId) ||
    ![friendship.requesterId, friendship.recipientId].includes(actorId) ||
    !isValidTimestamp(now) ||
    !isValidTimestamp(friendship.createdAt) ||
    !isValidTimestamp(friendship.updatedAt) ||
    now < friendship.updatedAt
  ) return null;

  const blockedByValue = friendship.blockedBy ?? null;
  if (
    (friendship.status === "blocked") !== isValidId(blockedByValue) ||
    (blockedByValue !== null && ![friendship.requesterId, friendship.recipientId].includes(blockedByValue))
  ) return null;

  let status = friendship.status;
  let blockedBy = blockedByValue;
  const isRequester = actorId === friendship.requesterId;
  const isRecipient = actorId === friendship.recipientId;

  if (action === "accept" && status === "pending" && isRecipient) {
    status = "accepted";
  } else if (action === "decline" && status === "pending" && isRecipient) {
    status = "declined";
  } else if (action === "cancel" && status === "pending" && isRequester) {
    status = "cancelled";
  } else if (action === "remove" && status === "accepted") {
    status = "removed";
  } else if (action === "block" && status !== "blocked") {
    status = "blocked";
    blockedBy = actorId;
  } else if (action === "unblock" && status === "blocked" && blockedBy === actorId) {
    status = "removed";
    blockedBy = null;
  } else {
    return null;
  }

  return { ...friendship, status, blockedBy, updatedAt: now };
}

/**
 * Split a positive integer amount (minor currency units) evenly.
 * Any remainder is assigned one minor unit at a time in stable,
 * lexicographically sorted participant-ID order.
 */
export function splitAmountEqually(totalMinor, participantIds) {
  if (
    !Number.isSafeInteger(totalMinor) ||
    totalMinor <= 0 ||
    !Array.isArray(participantIds) ||
    participantIds.length === 0 ||
    participantIds.some((id) => !isValidId(id)) ||
    new Set(participantIds).size !== participantIds.length ||
    totalMinor < participantIds.length
  ) return null;

  const ids = [...participantIds].sort();
  const base = Math.floor(totalMinor / ids.length);
  const remainder = totalMinor % ids.length;

  return ids.map((participantId, index) => ({
    participantId,
    amountMinor: base + (index < remainder ? 1 : 0),
  }));
}

/**
 * Validate a manually entered custom split without silently changing amounts.
 * Each participant must have one positive integer share and the total must match.
 */
export function validateCustomSplit(totalMinor, shares) {
  if (
    !Number.isSafeInteger(totalMinor) ||
    totalMinor <= 0 ||
    !Array.isArray(shares) ||
    shares.length === 0
  ) return false;

  const seen = new Set();
  let sum = 0;

  for (const share of shares) {
    if (
      !share ||
      !isValidId(share.participantId) ||
      seen.has(share.participantId) ||
      !Number.isSafeInteger(share.amountMinor) ||
      share.amountMinor <= 0
    ) return false;

    seen.add(share.participantId);
    sum += share.amountMinor;
    if (!Number.isSafeInteger(sum) || sum > totalMinor) return false;
  }

  return sum === totalMinor;
}

/**
 * Validate the invariant for a manually recorded event expense.
 * This is domain validation only; persistence and access control belong server-side.
 */
export function validateSharedExpense(expense, acceptedParticipantIds) {
  if (
    !expense ||
    !isValidId(expense.payerId) ||
    !Array.isArray(acceptedParticipantIds) ||
    acceptedParticipantIds.length === 0 ||
    acceptedParticipantIds.some((id) => !isValidId(id)) ||
    new Set(acceptedParticipantIds).size !== acceptedParticipantIds.length ||
    !acceptedParticipantIds.includes(expense.payerId) ||
    typeof expense.currency !== "string" ||
    !/^[A-Z]{3}$/.test(expense.currency) ||
    typeof expense.description !== "string" ||
    expense.description.trim().length === 0 ||
    expense.description.length > 160
  ) return false;

  return (
    Number.isSafeInteger(expense.totalMinor) &&
    expense.totalMinor > 0 &&
    Array.isArray(expense.shares) &&
    expense.shares.every((share) => acceptedParticipantIds.includes(share?.participantId)) &&
    validateCustomSplit(expense.totalMinor, expense.shares)
  );
}
