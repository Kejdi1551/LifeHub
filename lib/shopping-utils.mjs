export const SHOPPING_STORAGE_KEY = "lifehub.shopping.v1";
export const SHOPPING_CATEGORIES = ["Food", "Household", "Personal care", "Other"];
const MAX_ITEMS = 1000;
const MAX_TEXT = 120;

const validText = (value, max = MAX_TEXT) => typeof value === "string" && value.trim().length > 0 && value.trim().length <= max;
const validDate = (value) => {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [y, m, d] = value.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
};

export function sanitizeShoppingItems(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  return input.slice(0, MAX_ITEMS).filter((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return false;
    const valid = validText(item.id, 80) && !seen.has(item.id) &&
      validText(item.name) && Number.isSafeInteger(item.quantity) && item.quantity >= 1 && item.quantity <= 999 &&
      SHOPPING_CATEGORIES.includes(item.category) && typeof item.purchased === "boolean" &&
      typeof item.note === "string" && item.note.length <= 240 &&
      (item.addedAt === null || validDate(item.addedAt));
    if (valid) seen.add(item.id);
    return valid;
  }).map((item) => ({
    id: item.id, name: item.name.trim(), quantity: item.quantity, category: item.category,
    purchased: item.purchased, note: item.note.trim(), addedAt: item.addedAt,
  }));
}

/** @param {{id: string, name: string, quantity?: number, category?: string, note?: string, addedAt?: string | null}} input */
export function createShoppingItem({ id, name, quantity = 1, category = "Other", note = "", addedAt = null }) {
  if (!validText(id, 80) || !validText(name) || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999 ||
      !SHOPPING_CATEGORIES.includes(category) || typeof note !== "string" || note.length > 240 ||
      (addedAt !== null && !validDate(addedAt))) return null;
  return { id: id.trim(), name: name.trim(), quantity, category, note: note.trim(), addedAt, purchased: false };
}

export function filterShoppingItems(items, { query = "", status = "all", category = "all" } = {}) {
  const normalized = String(query).trim().toLocaleLowerCase();
  return sanitizeShoppingItems(items).filter((item) =>
    (status === "all" || (status === "needed" ? !item.purchased : item.purchased)) &&
    (category === "all" || item.category === category) &&
    (!normalized || (item.name + " " + item.note).toLocaleLowerCase().includes(normalized))
  );
}

export function summarizeShopping(items) {
  const safe = sanitizeShoppingItems(items);
  return { total: safe.length, purchased: safe.filter((item) => item.purchased).length,
    remaining: safe.filter((item) => !item.purchased).length,
    unitsRemaining: safe.filter((item) => !item.purchased).reduce((sum, item) => sum + item.quantity, 0) };
}
