/**
 * @typedef {{id?: string, title?: string, done?: boolean, dueDate?: string, createdAt?: number}} OverviewTask
 * @typedef {{id?: string, type?: string, category?: string, date?: string, createdAt?: number}} OverviewFinanceRecord
 * @typedef {{id?: string, name?: string, purchased?: boolean, addedAt?: string | null}} OverviewShoppingItem
 * @typedef {{id?: string, name?: string, checkIns?: string[]}} OverviewHabit
 */

const validDate = (value) => {
  if (typeof value !== "string" || !/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
};
/**
 * @param {{tasks?: OverviewTask[], financeRecords?: OverviewFinanceRecord[], shoppingItems?: OverviewShoppingItem[], habits?: OverviewHabit[], limit?: number}} [options]
 * @returns {Array<{id: string, kind: "task"|"finance"|"shopping"|"habit", title: string, detail: string, date: string|null, timestamp: number}>}
 */
export function buildOverviewActivity({ tasks = [], financeRecords = [], shoppingItems = [], habits = [], limit = 8 } = {}) {
  const events = [];
  for (const task of tasks) {
    if (task && typeof task.title === "string" && Number.isSafeInteger(task.createdAt)) {
      events.push({ id: "task-" + task.id, kind: "task", title: "Planner task", detail: task.title, date: validDate(task.dueDate) ? task.dueDate : null, timestamp: task.createdAt });
    }
  }
  for (const record of financeRecords) {
    if (record && validDate(record.date) && Number.isSafeInteger(record.createdAt)) {
      events.push({ id: "finance-" + record.id, kind: "finance", title: record.type === "income" ? "Income recorded" : "Expense recorded", detail: record.category, date: record.date, timestamp: record.createdAt });
    }
  }
  for (const item of shoppingItems) {
    if (item && typeof item.name === "string" && validDate(item.addedAt)) {
      const timestamp = new Date(item.addedAt + "T12:00:00").getTime();
      events.push({ id: "shopping-" + item.id, kind: "shopping", title: "Shopping list item", detail: item.name + (item.purchased ? " · purchased" : " · needed"), date: item.addedAt, timestamp });
    }
  }
  for (const habit of habits) {
    if (!habit || typeof habit.name !== "string" || !Array.isArray(habit.checkIns)) continue;
    for (const date of habit.checkIns) {
      if (!validDate(date)) continue;
      const timestamp = new Date(date + "T12:00:00").getTime();
      events.push({ id: "habit-" + habit.id + "-" + date, kind: "habit", title: "Habit completed", detail: habit.name, date, timestamp });
    }
  }
  const safeLimit = Number.isInteger(limit) ? Math.min(30, Math.max(1, limit)) : 8;
  return events.filter(event => Number.isFinite(event.timestamp)).sort((a,b) => b.timestamp-a.timestamp || b.id.localeCompare(a.id)).slice(0,safeLimit);
}
