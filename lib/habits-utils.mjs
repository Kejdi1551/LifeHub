export const HABITS_STORAGE_KEY = "lifehub.habits.v1";
export const HABIT_DAYS = [
  { value: 0, short: "Sun", label: "Sunday" }, { value: 1, short: "Mon", label: "Monday" },
  { value: 2, short: "Tue", label: "Tuesday" }, { value: 3, short: "Wed", label: "Wednesday" },
  { value: 4, short: "Thu", label: "Thursday" }, { value: 5, short: "Fri", label: "Friday" },
  { value: 6, short: "Sat", label: "Saturday" },
];
const MAX_HABITS = 100;
const MAX_CHECKINS = 5000;
const validId = (value) => typeof value === "string" && value.trim().length > 0 && value.length <= 80;
export function isValidHabitDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}
const dateFromParts = (year, month, day) => new Date(year, month, day);
export function formatHabitDate(date) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}
export function shiftHabitDate(value, offset) {
  if (!isValidHabitDate(value) || !Number.isSafeInteger(offset) || Math.abs(offset) > 5000) return null;
  const [year, month, day] = value.split("-").map(Number);
  return formatHabitDate(dateFromParts(year, month - 1, day + offset));
}
export function sanitizeHabits(input) {
  if (!Array.isArray(input)) return [];
  const seen = new Set();
  return input.slice(0, MAX_HABITS).filter((habit) => {
    if (!habit || typeof habit !== "object" || Array.isArray(habit)) return false;
    const valid = validId(habit.id) && !seen.has(habit.id) &&
      typeof habit.name === "string" && habit.name.trim().length > 0 && habit.name.trim().length <= 80 &&
      typeof habit.color === "string" && ["green", "blue", "orange", "purple"].includes(habit.color) &&
      Array.isArray(habit.days) && habit.days.length >= 1 && habit.days.length <= 7 &&
      habit.days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6) &&
      new Set(habit.days).size === habit.days.length &&
      Array.isArray(habit.checkIns) && habit.checkIns.length <= MAX_CHECKINS &&
      habit.checkIns.every(isValidHabitDate) && new Set(habit.checkIns).size === habit.checkIns.length &&
      isValidHabitDate(habit.createdAt);
    if (valid) seen.add(habit.id);
    return valid;
  }).map((habit) => ({ id: habit.id, name: habit.name.trim(), color: habit.color,
    days: [...habit.days].sort((a, b) => a - b), checkIns: [...new Set(habit.checkIns)].sort() , createdAt: habit.createdAt }));
}
export function createHabit({ id, name, days = [0,1,2,3,4,5,6], color = "green", createdAt }) {
  if (!validId(id) || typeof name !== "string" || !name.trim() || name.trim().length > 80 ||
      !Array.isArray(days) || days.length < 1 || days.length > 7 ||
      !days.every((day) => Number.isInteger(day) && day >= 0 && day <= 6) || new Set(days).size !== days.length ||
      !["green", "blue", "orange", "purple"].includes(color) || !isValidHabitDate(createdAt)) return null;
  return { id: id.trim(), name: name.trim(), days: [...days].sort((a,b)=>a-b), color, checkIns: [], createdAt };
}
export function toggleHabitCheckIn(habit, date) {
  const safe = sanitizeHabits([habit])[0];
  if (!safe || !isValidHabitDate(date) || date < safe.createdAt) return null;
  const checkIns = new Set(safe.checkIns);
  if (checkIns.has(date)) checkIns.delete(date); else checkIns.add(date);
  return { ...safe, checkIns: [...checkIns].sort() };
}
function isScheduled(habit, date) {
  const [year, month, day] = date.split("-").map(Number);
  return habit.days.includes(new Date(year, month - 1, day).getDay());
}
export function getHabitStats(habit, today) {
  const safe = sanitizeHabits([habit])[0];
  if (!safe || !isValidHabitDate(today)) return null;
  const checks = new Set(safe.checkIns);
  let currentStreak = 0;
  let cursor = today;
  if (isScheduled(safe, cursor) && !checks.has(cursor)) cursor = shiftHabitDate(cursor, -1);
  for (let i = 0; i < 3660 && cursor && cursor >= safe.createdAt; i++) {
    if (isScheduled(safe, cursor)) {
      if (!checks.has(cursor)) break;
      currentStreak++;
    }
    cursor = shiftHabitDate(cursor, -1);
  }
  let bestStreak = 0, running = 0, previousCheckIn = null;
  const historicalCheckIns = safe.checkIns.filter((date) =>
    date >= safe.createdAt && date <= today && isScheduled(safe, date)
  ).sort();
  for (const date of historicalCheckIns) {
    let expected = previousCheckIn ? shiftHabitDate(previousCheckIn, 1) : null;
    while (expected && expected < date && !isScheduled(safe, expected)) expected = shiftHabitDate(expected, 1);
    running = expected === date ? running + 1 : 1;
    bestStreak = Math.max(bestStreak, running);
    previousCheckIn = date;
  }
  const last7 = Array.from({length:7}, (_, index) => shiftHabitDate(today, index - 6));
  const scheduledLast7 = last7.filter((date) => date && date >= safe.createdAt && isScheduled(safe, date));
  const completedLast7 = scheduledLast7.filter((date) => checks.has(date)).length;
  return { currentStreak, bestStreak, completedLast7, scheduledLast7: scheduledLast7.length,
    weeklyRate: scheduledLast7.length ? Math.round(completedLast7 / scheduledLast7.length * 100) : 0 };
}
export function summarizeHabits(habits, today) {
  const safe = sanitizeHabits(habits);
  const stats = safe.map((habit) => getHabitStats(habit, today));
  const dueToday = safe.filter((habit) => isScheduled(habit, today));
  const completedToday = dueToday.filter((habit) => habit.checkIns.includes(today)).length;
  return { total: safe.length, dueToday: dueToday.length, completedToday,
    completionRate: dueToday.length ? Math.round(completedToday / dueToday.length * 100) : 0,
    currentStreak: stats.reduce((sum, item) => sum + (item?.currentStreak ?? 0), 0),
    checkInsLast7: stats.reduce((sum, item) => sum + (item?.completedLast7 ?? 0), 0) };
}
