/**
 * Validate a date-only value without accepting impossible calendar dates.
 * @param {string} value
 */
export function isValidDateOnly(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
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

/**
 * Keep valid planner records when browser storage contains a partially
 * corrupted array. Invalid records are skipped instead of discarding all data.
 * @param {unknown} value
 * @returns {Array<{id:string,title:string,dueDate:string,priority:string,category:string,done:boolean,createdAt:number}>}
 */
export function sanitizeStoredTasks(value) {
  if (!Array.isArray(value)) return [];
  const seenIds = new Set();
  return value.filter((task) => {
    if (
      task === null ||
      typeof task !== "object" ||
      typeof task.id !== "string" ||
      task.id.length === 0 ||
      task.id.length > 100 ||
      seenIds.has(task.id) ||
      typeof task.title !== "string" ||
      task.title.trim().length === 0 ||
      task.title.length > 120 ||
      !isValidDateOnly(task.dueDate) ||
      !["Low", "Medium", "High"].includes(task.priority) ||
      typeof task.category !== "string" ||
      task.category.trim().length === 0 ||
      task.category.length > 40 ||
      typeof task.done !== "boolean" ||
      typeof task.createdAt !== "number" ||
      !Number.isFinite(task.createdAt) ||
      task.createdAt < 0
    ) return false;
    seenIds.add(task.id);
    return true;
  });
}

/**
 * Parse a versioned Planner backup. Reject the whole file if any task is
 * malformed so importing a damaged backup never silently drops user data.
 * @param {unknown} value
 * @returns {Array<{id:string,title:string,dueDate:string,priority:string,category:string,done:boolean,createdAt:number}> | null}
 */
export function parsePlannerBackup(value) {
  if (
    value === null ||
    typeof value !== "object" ||
    value.schemaVersion !== 1 ||
    !Array.isArray(value.tasks)
  ) return null;

  const tasks = sanitizeStoredTasks(value.tasks);
  return tasks.length === value.tasks.length ? tasks : null;
}
 
/**
 * Check whether a valid due date falls between today and the next N days,
 * inclusive. Date-only arithmetic is performed in UTC to avoid DST shifts.
 * @param {string} dueDate
 * @param {string} today
 * @param {number} days
 */
export function isDueWithinDays(dueDate, today, days) {
  if (!isValidDateOnly(dueDate) || !isValidDateOnly(today) || !Number.isInteger(days) || days < 1) return false;
  const lastDay = new Date(Date.parse(today + "T00:00:00.000Z") + (days - 1) * 86400000)
    .toISOString()
    .slice(0, 10);
  return dueDate >= today && dueDate <= lastDay;
}


/**
 * Match a task against one of the Planner's due-date quick filters.
 * Completed tasks are intentionally excluded from the overdue view.
 * @param {{dueDate:string,done:boolean}} task
 * @param {string} today
 * @param {"Any date"|"Today"|"Next 7 days"|"Overdue"} filter
 */
export function matchesDueDateFilter(task, today, filter) {
  if (!task || !isValidDateOnly(task.dueDate) || !isValidDateOnly(today)) return false;
  if (filter === "Today") return task.dueDate === today;
  if (filter === "Next 7 days") return isDueWithinDays(task.dueDate, today, 7);
  if (filter === "Overdue") return task.done === false && isOverdue(task.dueDate, today);
  return filter === "Any date";
}


/**
 * Add whole calendar days to a valid date-only value using UTC arithmetic.
 * @param {string} value
 * @param {number} amount
 * @returns {string}
 */
export function addDaysToDate(value, amount) {
  if (!isValidDateOnly(value) || !Number.isInteger(amount)) return "";
  const timestamp = Date.parse(value + "T00:00:00.000Z") + amount * 86400000;
  const result = new Date(timestamp);
  return Number.isFinite(timestamp) ? result.toISOString().slice(0, 10) : "";
}

/**
 * Return a Monday-first calendar range for month, week, or day view.
 * Month view always returns six full weeks for a stable grid.
 * @param {string} anchorDate
 * @param {"Month"|"Week"|"Day"} view
 * @returns {string[]}
 */
export function getCalendarDates(anchorDate, view) {
  if (!isValidDateOnly(anchorDate)) return [];
  if (view === "Day") return [anchorDate];

  const [year, month, day] = anchorDate.split("-").map(Number);
  const anchor = new Date(Date.UTC(year, month - 1, day));
  const weekday = (anchor.getUTCDay() + 6) % 7;
  const start = view === "Month"
    ? addDaysToDate(`${year}-${String(month).padStart(2, "0")}-01`, -((new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7))
    : addDaysToDate(anchorDate, -weekday);
  const count = view === "Month" ? 42 : 7;
  return Array.from({ length: count }, (_, index) => addDaysToDate(start, index));
}
