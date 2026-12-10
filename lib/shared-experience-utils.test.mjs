import test from "node:test";
import assert from "node:assert/strict";
import {
  createFriendRequest,
  splitAmountEqually,
  transitionFriendship,
  validateCustomSplit,
  validateSharedExpense,
} from "./shared-experience-utils.mjs";

test("creates valid pending friend requests and rejects self or malformed requests", () => {
  assert.deepEqual(createFriendRequest({ requesterId: "alice", recipientId: "bob", now: 100 }), {
    requesterId: "alice",
    recipientId: "bob",
    status: "pending",
    blockedBy: null,
    createdAt: 100,
    updatedAt: 100,
  });
  assert.equal(createFriendRequest({ requesterId: "alice", recipientId: "alice", now: 100 }), null);
  assert.equal(createFriendRequest({ requesterId: "", recipientId: "bob", now: 100 }), null);
  assert.equal(createFriendRequest({ requesterId: "alice", recipientId: "bob", now: -1 }), null);
});

test("only the recipient can accept or decline a pending friend request", () => {
  const request = createFriendRequest({ requesterId: "alice", recipientId: "bob", now: 100 });
  assert.equal(transitionFriendship(request, "accept", "alice", 110), null);
  assert.equal(transitionFriendship(request, "decline", "alice", 110), null);
  assert.equal(transitionFriendship(request, "accept", "mallory", 110), null);
  assert.deepEqual(transitionFriendship(request, "accept", "bob", 110), {
    ...request,
    status: "accepted",
    updatedAt: 110,
  });
  assert.equal(transitionFriendship(request, "decline", "bob", 110).status, "declined");
});

test("only the requester can cancel and either accepted friend can remove", () => {
  const request = createFriendRequest({ requesterId: "alice", recipientId: "bob", now: 100 });
  assert.equal(transitionFriendship(request, "cancel", "bob", 110), null);
  assert.equal(transitionFriendship(request, "cancel", "alice", 110).status, "cancelled");
  const accepted = transitionFriendship(request, "accept", "bob", 110);
  assert.equal(transitionFriendship(accepted, "remove", "alice", 120).status, "removed");
  assert.equal(transitionFriendship(accepted, "remove", "bob", 120).status, "removed");
});

test("block and unblock are restricted to the blocking user", () => {
  const request = createFriendRequest({ requesterId: "alice", recipientId: "bob", now: 100 });
  const blocked = transitionFriendship(request, "block", "bob", 110);
  assert.equal(blocked.status, "blocked");
  assert.equal(blocked.blockedBy, "bob");
  assert.equal(transitionFriendship(blocked, "unblock", "alice", 120), null);
  const unblocked = transitionFriendship(blocked, "unblock", "bob", 120);
  assert.equal(unblocked.status, "removed");
  assert.equal(unblocked.blockedBy, null);
});

test("rejects invalid friendship transitions and malformed records", () => {
  const request = createFriendRequest({ requesterId: "alice", recipientId: "bob", now: 100 });
  assert.equal(transitionFriendship(request, "remove", "alice", 110), null);
  assert.equal(transitionFriendship({ ...request, status: "unknown" }, "accept", "bob", 110), null);
  assert.equal(transitionFriendship(request, "accept", "bob", Number.NaN), null);
});

test("splits minor currency units evenly with deterministic remainder", () => {
  assert.deepEqual(splitAmountEqually(1000, ["bob", "alice", "carol"]), [
    { participantId: "alice", amountMinor: 334 },
    { participantId: "bob", amountMinor: 333 },
    { participantId: "carol", amountMinor: 333 },
  ]);
  assert.deepEqual(splitAmountEqually(10, ["b", "a"]), [
    { participantId: "a", amountMinor: 5 },
    { participantId: "b", amountMinor: 5 },
  ]);
  assert.deepEqual(splitAmountEqually(1, ["only"]), [
    { participantId: "only", amountMinor: 1 },
  ]);
});

test("rejects invalid equal splits", () => {
  for (const [amount, ids] of [
    [0, ["a"]],
    [-1, ["a"]],
    [1.5, ["a"]],
    [1, ["a", "b"]],
    [10, []],
    [10, ["a", "a"]],
    [10, [""]],
    [Number.MAX_SAFE_INTEGER + 1, ["a"]],
  ]) assert.equal(splitAmountEqually(amount, ids), null);
});

test("validates custom splits exactly without floating point arithmetic", () => {
  assert.equal(validateCustomSplit(1000, [
    { participantId: "alice", amountMinor: 600 },
    { participantId: "bob", amountMinor: 400 },
  ]), true);
  assert.equal(validateCustomSplit(1000, [
    { participantId: "alice", amountMinor: 600 },
    { participantId: "bob", amountMinor: 399 },
  ]), false);
  assert.equal(validateCustomSplit(1000, [
    { participantId: "alice", amountMinor: 600 },
    { participantId: "alice", amountMinor: 400 },
  ]), false);
  assert.equal(validateCustomSplit(1000, [
    { participantId: "alice", amountMinor: 1000.5 },
  ]), false);
  assert.equal(validateCustomSplit(1000, []), false);
});

test("validates expense payer membership, currency, participants, and exact totals", () => {
  const expense = {
    payerId: "alice",
    description: "Concert tickets",
    currency: "PLN",
    totalMinor: 30000,
    shares: [
      { participantId: "alice", amountMinor: 15000 },
      { participantId: "bob", amountMinor: 15000 },
    ],
  };
  assert.equal(validateSharedExpense(expense, ["alice", "bob"]), true);
  assert.equal(validateSharedExpense({ ...expense, payerId: "mallory" }, ["alice", "bob"]), false);
  assert.equal(validateSharedExpense({ ...expense, currency: "pln" }, ["alice", "bob"]), false);
  assert.equal(validateSharedExpense({ ...expense, totalMinor: 30001 }, ["alice", "bob"]), false);
  assert.equal(validateSharedExpense({ ...expense, shares: [...expense.shares, { participantId: "mallory", amountMinor: 1 }] }, ["alice", "bob"]), false);
  assert.equal(validateSharedExpense({ ...expense, description: " " }, ["alice", "bob"]), false);
});


test("rejects out-of-order friendship timestamps and inconsistent block metadata", () => {
  const request = createFriendRequest({ requesterId: "alice", recipientId: "bob", now: 100 });
  assert.equal(transitionFriendship(request, "accept", "bob", 99), null);
  assert.equal(transitionFriendship({ ...request, blockedBy: "mallory" }, "accept", "bob", 110), null);
  assert.equal(transitionFriendship({ ...request, status: "blocked" }, "unblock", "bob", 110), null);
  const blocked = transitionFriendship(request, "block", "alice", 110);
  assert.equal(transitionFriendship({ ...blocked, blockedBy: "mallory" }, "unblock", "alice", 120), null);
  assert.equal(transitionFriendship(blocked, "unblock", "alice", 109), null);
});
