const validDate = (value) => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value);
export function buildOverviewActivity({ tasks = [], financeRecords = [], shoppingItems = [], habits = [], limit = 8 } = {}) {
  const events = [];
  for (const task of tasks) {
    if (task && typeof task.title === "string" && Number.isSafeInteger(task.createdAt)) {
      events.push({ id: "task-" + task.id, kind: "task", title: task.done ? "Task completed" : "Task added", detail: task.title, date: validDate(task.dueDate) ? task.dueDate : null, timestamp: task.createdAt });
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
      events.push({ id: "shopping-" + item.id, kind: "shopping", title: item.purchased ? "Item purchased" : "Item added to shopping", detail: item.name, date: item.addedAt, timestamp });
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
