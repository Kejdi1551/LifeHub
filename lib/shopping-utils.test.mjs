import test from "node:test";
import assert from "node:assert/strict";
import { createShoppingItem, filterShoppingItems, sanitizeShoppingItems, summarizeShopping } from "./shopping-utils.mjs";

const base = { id: "milk-1", name: "Milk", quantity: 2, category: "Food", note: "", addedAt: "2026-12-10", purchased: false };

test("creates a valid item and trims text", () => {
  assert.deepEqual(createShoppingItem({ id: " x ", name: " Milk ", quantity: 2, category: "Food" }),
    { id: "x", name: "Milk", quantity: 2, category: "Food", note: "", addedAt: null, purchased: false });
});
test("rejects invalid quantities, categories and impossible dates", () => {
  assert.equal(createShoppingItem({ id: "a", name: "Milk", quantity: 0 }), null);
  assert.equal(createShoppingItem({ id: "a", name: "Milk", category: "Unknown" }), null);
  assert.equal(createShoppingItem({ id: "a", name: "Milk", addedAt: "2026-02-30" }), null);
});
test("sanitizes malformed storage and duplicate identifiers", () => {
  assert.deepEqual(sanitizeShoppingItems([base, base, null, { ...base, quantity: 1.5 }]), [base]);
});
test("filters by query, status and category together", () => {
  const items = [base, { ...base, id: "soap", name: "Soap", category: "Personal care", purchased: true }];
  assert.deepEqual(filterShoppingItems(items, { query: "milk", status: "needed", category: "Food" }).map(x => x.id), ["milk-1"]);
  assert.deepEqual(filterShoppingItems(items, { status: "purchased" }).map(x => x.id), ["soap"]);
});
test("summarizes items and remaining units", () => {
  assert.deepEqual(summarizeShopping([base, { ...base, id: "bread", quantity: 3, purchased: true }]),
    { total: 2, purchased: 1, remaining: 1, unitsRemaining: 2 });
});
