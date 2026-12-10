export const FINANCE_STORAGE_KEY = "lifehub.finance.v1";
export const FINANCE_BUDGET_KEY = "lifehub.finance.budget.v1";
export const FINANCE_CATEGORIES = {
  expense: ["Food", "Transport", "Home", "Health", "Shopping", "Entertainment", "Bills", "Other"],
  income: ["Salary", "Freelance", "Gift", "Investment", "Other"],
};
const MAX_RECORDS = 5000;
const ID_RE = /^[a-zA-Z0-9_-]{1,80}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidFinanceDate(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

export function sanitizeFinanceRecords(value) {
  if (!Array.isArray(value)) return [];
  const seen = new Set();
  const records = [];
  for (const item of value.slice(0, MAX_RECORDS)) {
    if (!item || typeof item !== "object" || Array.isArray(item)) continue;
    const { id, type, amountMinor, category, note, date, createdAt } = item;
    if (typeof id !== "string" || !ID_RE.test(id) || seen.has(id)) continue;
    if (type !== "income" && type !== "expense") continue;
    if (!Number.isSafeInteger(amountMinor) || amountMinor <= 0 || amountMinor > 100_000_000_00) continue;
    if (typeof category !== "string" || !FINANCE_CATEGORIES[type].includes(category)) continue;
    if (typeof note !== "string" || note.length > 120 || note.trim() !== note) continue;
    if (!isValidFinanceDate(date)) continue;
    if (!Number.isSafeInteger(createdAt) || createdAt < 0) continue;
    seen.add(id);
    records.push({ id, type, amountMinor, category, note, date, createdAt });
  }
  return records;
}

export function sanitizeMonthlyBudget(value) {
  return Number.isSafeInteger(value) && value >= 0 && value <= 100_000_000_00 ? value : 0;
}

export function summarizeFinance(records, month) {
  const valid = sanitizeFinanceRecords(records).filter((record) => record.date.startsWith(month));
  const incomeMinor = valid.filter((record) => record.type === "income").reduce((sum, record) => sum + record.amountMinor, 0);
  const expenseMinor = valid.filter((record) => record.type === "expense").reduce((sum, record) => sum + record.amountMinor, 0);
  const byCategory = {};
  for (const record of valid.filter((item) => item.type === "expense")) {
    byCategory[record.category] = (byCategory[record.category] || 0) + record.amountMinor;
  }
  return { incomeMinor, expenseMinor, balanceMinor: incomeMinor - expenseMinor, transactionCount: valid.length, byCategory };
}
