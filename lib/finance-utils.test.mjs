import test from "node:test";
import assert from "node:assert/strict";
import { sanitizeFinanceRecords, sanitizeMonthlyBudget, summarizeFinance, isValidFinanceDate } from "./finance-utils.mjs";

const records = [
  { id: "a", type: "income", amountMinor: 250000, category: "Salary", note: "", date: "2026-12-02", createdAt: 1 },
  { id: "b", type: "expense", amountMinor: 12550, category: "Food", note: "Groceries", date: "2026-12-03", createdAt: 2 },
  { id: "c", type: "expense", amountMinor: 5000, category: "Transport", note: "", date: "2026-11-30", createdAt: 3 },
];

test("validates calendar dates without accepting normalized invalid dates", () => {
  assert.equal(isValidFinanceDate("2024-02-29"), true);
  assert.equal(isValidFinanceDate("2025-02-29"), false);
  assert.equal(isValidFinanceDate("2026-13-01"), false);
});
test("sanitizes records, rejects duplicates and malformed values", () => {
  assert.equal(sanitizeFinanceRecords([...records, records[0], { ...records[1], amountMinor: 0 }]).length, 3);
  assert.deepEqual(sanitizeFinanceRecords({ records }), []);
});
test("summarizes only the selected month using integer minor units", () => {
  assert.deepEqual(summarizeFinance(records, "2026-12"), {
    incomeMinor: 250000, expenseMinor: 12550, balanceMinor: 237450,
    transactionCount: 2, byCategory: { Food: 12550 },
  });
});
test("monthly budget accepts only bounded non-negative safe integers", () => {
  assert.equal(sanitizeMonthlyBudget(120000), 120000);
  assert.equal(sanitizeMonthlyBudget(-1), 0);
  assert.equal(sanitizeMonthlyBudget(1.2), 0);
});
