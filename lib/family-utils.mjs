const MAX_ID = 128;
const MAX_FAMILY_MEMBERS = 4;
const FAMILY_ROLES = ["parent", "member"];
const TASK_STATUSES = ["open", "completed"];

const validId = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= MAX_ID;
const validTime = (value) => Number.isSafeInteger(value) && value >= 0;
const validText = (value, max, allowEmpty = false) =>
  typeof value === "string" && value.trim().length <= max && (allowEmpty || value.trim().length > 0);

export function createFamilySpace({ id, name, ownerId, now = Date.now(), maxMembers = MAX_FAMILY_MEMBERS }) {
  if (!validId(id) || !validId(ownerId) || !validText(name, 60) || !validTime(now) ||
      !Number.isSafeInteger(maxMembers) || maxMembers < 2 || maxMembers > MAX_FAMILY_MEMBERS) return null;
  return {
    id, name: name.trim(), ownerId, maxMembers, status: "active",
    createdAt: now, updatedAt: now,
    members: [{ userId: ownerId, role: "parent", status: "accepted", joinedAt: now }],
  };
}

export function inviteFamilyMember(family, actorId, inviteeId, role = "member", now = Date.now()) {
  if (!family || family.status !== "active" || !validId(actorId) || actorId !== family.ownerId ||
      !validId(inviteeId) || inviteeId === actorId || !FAMILY_ROLES.includes(role) ||
      !validTime(now) || now < family.updatedAt || !Array.isArray(family.members) ||
      family.members.some((m) => m.userId === inviteeId && ["accepted", "invited"].includes(m.status)) ||
      family.members.filter((m) => m.status === "accepted").length >= family.maxMembers) return null;
  return { familyId: family.id, inviteeId, invitedBy: actorId, role, status: "pending", createdAt: now, updatedAt: now };
}

export function transitionFamilyInvitation(invitation, action, actorId, now = Date.now()) {
  if (!invitation || !validId(invitation.familyId) || !validId(invitation.inviteeId) ||
      !validId(invitation.invitedBy) || !FAMILY_ROLES.includes(invitation.role) ||
      !["pending", "accepted", "declined", "cancelled"].includes(invitation.status) ||
      !validTime(invitation.createdAt) || !validTime(invitation.updatedAt) ||
      !validId(actorId) || !validTime(now) || now < invitation.updatedAt) return null;
  let status;
  if (action === "accept" && invitation.status === "pending" && actorId === invitation.inviteeId) status = "accepted";
  else if (action === "decline" && invitation.status === "pending" && actorId === invitation.inviteeId) status = "declined";
  else if (action === "cancel" && invitation.status === "pending" && actorId === invitation.invitedBy) status = "cancelled";
  else return null;
  return { ...invitation, status, updatedAt: now };
}

/** Membership is passed from a trusted server-side query; this helper is not authorization. */
export function canAccessFamily(family, actorId) {
  return Boolean(family && family.status === "active" && validId(actorId) &&
    Array.isArray(family.members) && family.members.some((m) =>
      m.userId === actorId && m.status === "accepted"));
}

export function createFamilyTask({ id, familyId, createdBy, assignedTo, title, description = "", dueDate = null, now = Date.now(), members }) {
  if (!validId(id) || !validId(familyId) || !validId(createdBy) || !validId(assignedTo) ||
      !validText(title, 120) || !validText(description, 500, true) || !validTime(now) ||
      !Array.isArray(members) || !members.includes(createdBy) || !members.includes(assignedTo) ||
      (dueDate !== null && (typeof dueDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)))) return null;
  return { id, familyId, createdBy, assignedTo, title: title.trim(), description: description.trim(),
    dueDate, status: "open", completedBy: null, createdAt: now, updatedAt: now, completedAt: null };
}

export function transitionFamilyTask(task, action, actorId, activeMemberIds, now = Date.now()) {
  if (!task || !validId(task.id) || !validId(task.familyId) || !validId(task.createdBy) ||
      !validId(task.assignedTo) || !TASK_STATUSES.includes(task.status) || !validId(actorId) ||
      !Array.isArray(activeMemberIds) || !activeMemberIds.includes(actorId) ||
      !validTime(task.createdAt) || !validTime(task.updatedAt) || !validTime(now) || now < task.updatedAt) return null;
  if (action === "complete" && task.status === "open" && (actorId === task.assignedTo || actorId === task.createdBy)) {
    return { ...task, status: "completed", completedBy: actorId, completedAt: now, updatedAt: now };
  }
  if (action === "reopen" && task.status === "completed" && (actorId === task.createdBy || actorId === task.assignedTo)) {
    return { ...task, status: "open", completedBy: null, completedAt: null, updatedAt: now };
  }
  return null;
}

export function createFamilyShoppingItem({ id, familyId, createdBy, assignedTo = null, name, quantity = 1, note = "", now = Date.now(), members }) {
  if (!validId(id) || !validId(familyId) || !validId(createdBy) ||
      (assignedTo !== null && (!validId(assignedTo) || !members?.includes(assignedTo))) ||
      !validText(name, 120) || !validText(note, 240, true) ||
      !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999 ||
      !validTime(now) || !Array.isArray(members) || !members.includes(createdBy)) return null;
  return { id, familyId, createdBy, assignedTo, name: name.trim(), quantity, note: note.trim(),
    status: "needed", addedAt: now, updatedAt: now, checkedBy: null, checkedAt: null };
}

export function transitionFamilyShoppingItem(item, action, actorId, activeMemberIds, now = Date.now()) {
  if (!item || !validId(item.id) || !validId(item.familyId) || !validId(actorId) ||
      !["needed", "purchased"].includes(item.status) || !Array.isArray(activeMemberIds) ||
      !activeMemberIds.includes(actorId) || !validTime(item.addedAt) || !validTime(item.updatedAt) ||
      !validTime(now) || now < item.updatedAt) return null;
  if (action === "purchase" && item.status === "needed" && (!item.assignedTo || item.assignedTo === actorId)) {
    return { ...item, status: "purchased", checkedBy: actorId, checkedAt: now, updatedAt: now };
  }
  if (action === "reopen" && item.status === "purchased") {
    return { ...item, status: "needed", checkedBy: null, checkedAt: null, updatedAt: now };
  }
  return null;
}
