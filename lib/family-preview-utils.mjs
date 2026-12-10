const MAX_CHORES = 300;
const MAX_ITEMS = 500;
const MAX_TEXT = 120;
const DUE_OPTIONS = ["Today", "Tomorrow", "This weekend"];
const validText = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= MAX_TEXT;

/**
 * @typedef {{id:string,title:string,assignee:string,due:string,done:boolean}} FamilyPreviewChore
 * @typedef {{id:string,name:string,quantity:number,assignee:string,bought:boolean}} FamilyPreviewItem
 * @typedef {{chores:FamilyPreviewChore[],items:FamilyPreviewItem[]}} FamilyPreviewState
 */

/** @param {unknown} input @param {string[]} memberIds @returns {FamilyPreviewState|null} */
export function sanitizeFamilyPreviewState(input, memberIds) {
  if (!input || typeof input !== "object" || Array.isArray(input) ||
      !Array.isArray(input.chores) || !Array.isArray(input.items) ||
      !Array.isArray(memberIds) || memberIds.length < 1 || memberIds.length > 4 ||
      memberIds.some(id => !validText(id)) || new Set(memberIds).size !== memberIds.length) return null;

  const members = new Set(memberIds);
  const choreIds = new Set();
  const chores = input.chores.slice(0, MAX_CHORES).filter((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const chore = value;
    if (!validText(chore.id) || choreIds.has(chore.id) || !validText(chore.title) ||
        typeof chore.assignee !== "string" || !members.has(chore.assignee) ||
        !DUE_OPTIONS.includes(chore.due) || typeof chore.done !== "boolean") return false;
    choreIds.add(chore.id);
    return true;
  }).map(chore => ({
    id: chore.id.trim(), title: chore.title.trim(), assignee: chore.assignee,
    due: chore.due, done: chore.done,
  }));

  const itemIds = new Set();
  const items = input.items.slice(0, MAX_ITEMS).filter((value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const item = value;
    if (!validText(item.id) || itemIds.has(item.id) || !validText(item.name) ||
        !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > 999 ||
        typeof item.assignee !== "string" || (item.assignee !== "" && !members.has(item.assignee)) ||
        typeof item.bought !== "boolean") return false;
    itemIds.add(item.id);
    return true;
  }).map(item => ({
    id: item.id.trim(), name: item.name.trim(), quantity: item.quantity,
    assignee: item.assignee, bought: item.bought,
  }));

  return { chores, items };
}

/** @param {string|null} raw @param {string[]} memberIds @returns {FamilyPreviewState|null} */
export function parseFamilyPreviewState(raw, memberIds) {
  if (typeof raw !== "string" || raw.length > 1_000_000) return null;
  try {
    return sanitizeFamilyPreviewState(JSON.parse(raw), memberIds);
  } catch {
    return null;
  }
}
