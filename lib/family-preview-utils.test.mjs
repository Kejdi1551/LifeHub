import test from "node:test";
import assert from "node:assert/strict";
import { parseFamilyPreviewState, sanitizeFamilyPreviewState } from "./family-preview-utils.mjs";

const members = ["me", "alex", "sam"];
const valid = {
  chores: [{ id: "c1", title: "Clean kitchen", assignee: "sam", due: "Today", done: false }],
  items: [{ id: "i1", name: "Milk", quantity: 2, assignee: "alex", bought: false }],
};

test("sanitizes valid family preview chores and shopping items", () => {
  assert.deepEqual(sanitizeFamilyPreviewState(valid, members), valid);
});

test("rejects malformed roots and unknown family members", () => {
  assert.equal(sanitizeFamilyPreviewState(null, members), null);
  assert.equal(sanitizeFamilyPreviewState({ chores: [], items: [] }, []), null);
  const state = sanitizeFamilyPreviewState({
    chores: [{ ...valid.chores[0], assignee: "outsider" }],
    items: [{ ...valid.items[0], assignee: "outsider" }],
  }, members);
  assert.deepEqual(state, { chores: [], items: [] });
});

test("drops invalid and duplicate records and normalizes user text", () => {
  const state = sanitizeFamilyPreviewState({
    chores: [
      { ...valid.chores[0], title: "  Clean kitchen  " },
      { ...valid.chores[0], title: "Duplicate ID" },
      { ...valid.chores[0], id: "bad", due: "Yesterday" },
    ],
    items: [
      { ...valid.items[0], name: "  Milk  " },
      { ...valid.items[0], name: "Duplicate ID" },
      { ...valid.items[0], id: "bad", quantity: 0 },
    ],
  }, members);
  assert.deepEqual(state, {
    chores: [{ ...valid.chores[0], title: "Clean kitchen" }],
    items: [{ ...valid.items[0], name: "Milk" }],
  });
});

test("caps the number of persisted records", () => {
  const chores = Array.from({ length: 305 }, (_, i) => ({
    id: "c" + i, title: "Task " + i, assignee: "me", due: "Today", done: false,
  }));
  const items = Array.from({ length: 505 }, (_, i) => ({
    id: "i" + i, name: "Item " + i, quantity: 1, assignee: "", bought: false,
  }));
  const state = sanitizeFamilyPreviewState({ chores, items }, members);
  assert.equal(state.chores.length, 300);
  assert.equal(state.items.length, 500);
});

test("parses valid JSON and safely rejects corrupt or oversized storage", () => {
  assert.deepEqual(parseFamilyPreviewState(JSON.stringify(valid), members), valid);
  assert.equal(parseFamilyPreviewState("{broken", members), null);
  assert.equal(parseFamilyPreviewState("x".repeat(1_000_001), members), null);
  assert.equal(parseFamilyPreviewState(null, members), null);
});
