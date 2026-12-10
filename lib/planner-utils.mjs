/**
 * Validate a date-only value without accepting impossible calendar dates.
 * @param {string} value
 */
export function isValidDateOnly(value) {
  if (!/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) return false;
  const parsed = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

/**
 * Format a valid YYYY-MM-DD value in the user's locale.
 * @param {string} value
 */
export function formatDate(value) {
  if (!isValidDateOnly(value)) return value;
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" }).format(new Date(year, month - 1, day, 12));
}

/**
 * Compare date-only values lexically after validating their format.
 * @param {string} dueDate
 * @param {string} today
 */
export function isOverdue(dueDate, today) {
  return isValidDateOnly(dueDate) && isValidDateOnly(today) && dueDate < today;
}
