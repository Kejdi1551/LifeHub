const MAX_ID = 128;
const MAX_FAMILY_MEMBERS = 4;
const FAMILY_ROLES = ["parent", "member"];
const TASK_STATUSES = ["open", "completed"];

const validId = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= MAX_ID;
const validTime = (value) => Number.isSafeInteger(value) && value >= 0;
const validDateOnly = (value) => {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};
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
      !validTime(now) || now < family.updatedAt || !Number.isSafeInteger(family.maxMembers) || family.maxMembers < 2 || family.maxMembers > MAX_FAMILY_MEMBERS || !Array.isArray(family.members) ||
      family.members.some((m) => m.userId === inviteeId && ["accepted", "invited"].includes(m.status)) ||
      family.members.filter((m) => m.status === "accepted").length >= family.maxMembers) return null;
  return { familyId: family.id, inviteeId, invitedBy: actorId, role, status: "pending", createdAt: now, updatedAt: now, expiresAt: now + 7 * 24 * 60 * 60 * 1000 };
}

export function transitionFamilyInvitation(invitation, action, actorId, now = Date.now()) {
  if (!invitation || !validId(invitation.familyId) || !validId(invitation.inviteeId) ||
      !validId(invitation.invitedBy) || !FAMILY_ROLES.includes(invitation.role) ||
      !["pending", "accepted", "declined", "cancelled"].includes(invitation.status) ||
      !validTime(invitation.createdAt) || !validTime(invitation.updatedAt) || !validTime(invitation.expiresAt) || invitation.expiresAt <= invitation.createdAt ||
      !validId(actorId) || !validTime(now) || now < invitation.updatedAt) return null;
  if (invitation.status === "pending" && now >= invitation.expiresAt) {
    return { ...invitation, status: "expired", updatedAt: now };
  }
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
  if (action === "reopen" && item.status === "purchased" && (actorId === item.createdBy || actorId === item.checkedBy)) {
    return { ...item, status: "needed", checkedBy: null, checkedAt: null, updatedAt: now };
  }
  return null;
}

/** Archive is owner-only and intentionally irreversible in this domain model. */
export function archiveFamilySpace(family, actorId, now = Date.now()) {
  if (!family || family.status !== "active" || actorId !== family.ownerId ||
      !validTime(now) || !validTime(family.updatedAt) || now < family.updatedAt) return null;
  return { ...family, status: "archived", archivedAt: now, updatedAt: now };
}

/** Owner can remove a member; a member may leave themselves. Owner transfer is a separate workflow. */
export function removeFamilyMember(family, actorId, targetUserId, now = Date.now()) {
  if (!family || family.status !== "active" || !validId(actorId) || !validId(targetUserId) ||
      !Array.isArray(family.members) || !validTime(now) || !validTime(family.updatedAt) ||
      now < family.updatedAt || targetUserId === family.ownerId) return null;
  const target = family.members.find((member) => member.userId === targetUserId && member.status === "accepted");
  if (!target || (actorId !== family.ownerId && actorId !== targetUserId)) return null;
  return { ...family, members: family.members.map((member) =>
    member.userId === targetUserId ? { ...member, status: "removed", removedAt: now } : member),
    updatedAt: now };
}
