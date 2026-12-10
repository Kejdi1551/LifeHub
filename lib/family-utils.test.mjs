import test from "node:test";
import assert from "node:assert/strict";
import {
  createFamilySpace, inviteFamilyMember, transitionFamilyInvitation, canAccessFamily, archiveFamilySpace, removeFamilyMember,
  createFamilyTask, transitionFamilyTask, createFamilyShoppingItem, transitionFamilyShoppingItem,
} from "./family-utils.mjs";

const family = createFamilySpace({ id: "home-1", name: "The Smiths", ownerId: "parent-1", now: 100 });
const members = ["parent-1", "parent-2", "child-1", "child-2"];

test("creates a private family space with owner as parent and a four-member cap", () => {
  assert.equal(family.members[0].role, "parent");
  assert.equal(family.maxMembers, 4);
  assert.equal(createFamilySpace({ id: "x", name: "x", ownerId: "a", maxMembers: 5 }), null);
});
test("only owner can invite and family cannot exceed its member limit", () => {
  assert.equal(inviteFamilyMember(family, "child-1", "child-2", "member", 110), null);
  const invite = inviteFamilyMember(family, "parent-1", "parent-2", "parent", 110);
  assert.equal(invite.status, "pending");
  assert.equal(inviteFamilyMember({ ...family, members: members.map(userId => ({ userId, status: "accepted" })) }, "parent-1", "fifth", "member", 120), null);
});
test("invitee alone accepts or declines family invitation", () => {
  const invite = inviteFamilyMember(family, "parent-1", "child-1", "member", 110);
  assert.equal(transitionFamilyInvitation(invite, "accept", "parent-1", 120), null);
  assert.equal(transitionFamilyInvitation(invite, "accept", "child-1", 120).status, "accepted");
});
test("family visibility requires active accepted membership", () => {
  assert.equal(canAccessFamily(family, "parent-1"), true);
  assert.equal(canAccessFamily(family, "stranger"), false);
  assert.equal(canAccessFamily({ ...family, status: "archived" }, "parent-1"), false);
});
test("parent can assign a task to a family member; assigned member can complete it", () => {
  const task = createFamilyTask({ id: "task-1", familyId: "home-1", createdBy: "parent-1", assignedTo: "child-1", title: "Take out recycling", dueDate: "2026-12-12", members, now: 100 });
  assert.equal(task.status, "open");
  assert.equal(createFamilyTask({ id: "bad", familyId: "home-1", createdBy: "parent-1", assignedTo: "stranger", title: "Nope", members }), null);
  assert.equal(transitionFamilyTask(task, "complete", "child-2", members, 110), null);
  const done = transitionFamilyTask(task, "complete", "child-1", members, 110);
  assert.equal(done.status, "completed");
  assert.equal(done.completedBy, "child-1");
  assert.equal(transitionFamilyTask(done, "reopen", "parent-1", members, 120).status, "open");
});
test("family shopping item can be assigned and checked by its assignee", () => {
  const item = createFamilyShoppingItem({ id: "item-1", familyId: "home-1", createdBy: "parent-1", assignedTo: "parent-2", name: "Milk", quantity: 2, members, now: 100 });
  assert.equal(transitionFamilyShoppingItem(item, "purchase", "child-1", members, 110), null);
  const bought = transitionFamilyShoppingItem(item, "purchase", "parent-2", members, 110);
  assert.equal(bought.status, "purchased");
  assert.equal(bought.checkedBy, "parent-2");
  assert.equal(transitionFamilyShoppingItem(bought, "reopen", "parent-1", members, 120).status, "needed");
});
test("rejects malformed input and non-monotonic timestamps", () => {
  assert.equal(createFamilyTask({ id: "x", familyId: "f", createdBy: "p", assignedTo: "c", title: " ", members: ["p", "c"] }), null);
  const task = createFamilyTask({ id: "t", familyId: "f", createdBy: "p", assignedTo: "c", title: "Clean", members: ["p", "c"], now: 100 });
  assert.equal(transitionFamilyTask(task, "complete", "c", ["p", "c"], 99), null);
});

test("family invitations expire after seven days and cannot be accepted later", () => {
  const invite = inviteFamilyMember(family, "parent-1", "child-1", "member", 100);
  assert.equal(invite.expiresAt, 100 + 7 * 24 * 60 * 60 * 1000);
  const expired = transitionFamilyInvitation(invite, "accept", "child-1", invite.expiresAt);
  assert.equal(expired.status, "expired");
});
test("owner can remove a member, while a member can remove only themselves", () => {
  const withMember = { ...family, members: [...family.members, { userId: "child-1", role: "member", status: "accepted", joinedAt: 110 }] };
  assert.equal(removeFamilyMember(withMember, "child-1", "parent-1", 120), null);
  assert.equal(removeFamilyMember(withMember, "child-1", "parent-2", 120), null);
  const removed = removeFamilyMember(withMember, "parent-1", "child-1", 120);
  assert.equal(removed.members.find((m) => m.userId === "child-1").status, "removed");
});
test("only owner can archive a family space", () => {
  assert.equal(archiveFamilySpace(family, "child-1", 110), null);
  assert.equal(archiveFamilySpace(family, "parent-1", 110).status, "archived");
});
test("only creator or checker can reopen a purchased shopping item", () => {
  const item = createFamilyShoppingItem({ id: "item-x", familyId: "home-1", createdBy: "parent-1", name: "Bread", members, now: 100 });
  const bought = transitionFamilyShoppingItem(item, "purchase", "child-1", members, 110);
  assert.equal(transitionFamilyShoppingItem(bought, "reopen", "child-2", members, 120), null);
  assert.equal(transitionFamilyShoppingItem(bought, "reopen", "child-1", members, 120).status, "needed");
});
test("rejects impossible calendar dates in family tasks", () => {
  assert.equal(createFamilyTask({ id: "bad-date", familyId: "home-1", createdBy: "parent-1", assignedTo: "child-1", title: "Test", dueDate: "2026-02-30", members }), null);
});
