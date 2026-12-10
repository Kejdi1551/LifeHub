import test from "node:test";
import assert from "node:assert/strict";
import { formatDate, isOverdue, isValidDateOnly, matchesDueDateFilter } from "./planner-utils.mjs";

test("accepts real calendar dates and leap days", () => {
  assert.equal(isValidDateOnly("2024-02-29"), true);
  assert.equal(isValidDateOnly("2026-12-10"), true);
});

test("rejects malformed and impossible dates", () => {
  for (const value of ["", "2026-2-10", "2026-02-29", "2026-13-01", "not-a-date"]) {
    assert.equal(isValidDateOnly(value), false, value);
  }
});

test("formats valid dates and leaves invalid values untouched", () => {
  assert.notEqual(formatDate("2026-12-10"), "2026-12-10");
  assert.equal(formatDate("invalid"), "invalid");
});

test("marks only past dates as overdue", () => {
  assert.equal(isOverdue("2026-12-09", "2026-12-10"), true);
  assert.equal(isOverdue("2026-12-10", "2026-12-10"), false);
  assert.equal(isOverdue("2026-12-11", "2026-12-10"), false);
  assert.equal(isOverdue("2026-02-30", "2026-12-10"), false);
});

test("keeps valid stored tasks and skips only malformed records", async () => {
  const { sanitizeStoredTasks } = await import("./planner-utils.mjs");
  const valid = {
    id: "task-1",
    title: "Finish project",
    dueDate: "2026-12-10",
    priority: "High",
    category: "Work",
    done: false,
    createdAt: 1765324800000,
  };
  const result = sanitizeStoredTasks([
    valid,
    { ...valid, id: "bad-date", dueDate: "2026-02-30" },
    { ...valid, id: "bad-priority", priority: "Urgent" },
    { ...valid, id: "bad-time", createdAt: Number.NaN },
    null,
    "not-a-task",
  ]);
  assert.deepEqual(result, [valid]);
});

test("returns an empty list for non-array storage values", async () => {
  const { sanitizeStoredTasks } = await import("./planner-utils.mjs");
  assert.deepEqual(sanitizeStoredTasks(null), []);
  assert.deepEqual(sanitizeStoredTasks({}), []);
});

test("accepts a valid versioned planner backup", async () => {
  const { parsePlannerBackup } = await import("./planner-utils.mjs");
  const task = {
    id: "task-1",
    title: "Back up project",
    dueDate: "2026-12-10",
    priority: "Medium",
    category: "Personal",
    done: false,
    createdAt: 1765324800000,
  };
  assert.deepEqual(parsePlannerBackup({ schemaVersion: 1, tasks: [task] }), [task]);
  assert.deepEqual(parsePlannerBackup({ schemaVersion: 1, tasks: [] }), []);
});

test("rejects unsupported or partially corrupted planner backups", async () => {
  const { parsePlannerBackup } = await import("./planner-utils.mjs");
  const task = {
    id: "task-1",
    title: "Back up project",
    dueDate: "2026-12-10",
    priority: "Medium",
    category: "Personal",
    done: false,
    createdAt: 1765324800000,
  };
  assert.equal(parsePlannerBackup({ schemaVersion: 2, tasks: [task] }), null);
  assert.equal(parsePlannerBackup({ schemaVersion: 1, tasks: [task, null] }), null);
  assert.equal(parsePlannerBackup({ tasks: [task] }), null);
});

test("rejects duplicate IDs and values outside Planner field limits", async () => {
  const { sanitizeStoredTasks, parsePlannerBackup } = await import("./planner-utils.mjs");
  const task = {
    id: "task-1",
    title: "A valid task",
    dueDate: "2026-12-10",
    priority: "Low",
    category: "Personal",
    done: false,
    createdAt: 1765324800000,
  };
  const duplicate = { ...task, title: "Duplicate ID" };
  const tooLong = { ...task, id: "too-long-title", title: "x".repeat(121) };
  const negativeTime = { ...task, id: "negative-time", createdAt: -1 };
  assert.deepEqual(sanitizeStoredTasks([task, duplicate, tooLong, negativeTime]), [task]);
  assert.equal(parsePlannerBackup({ schemaVersion: 1, tasks: [task, duplicate] }), null);
});

test("checks upcoming due dates across a seven-day window", async () => {
  const { isDueWithinDays } = await import("./planner-utils.mjs");
  assert.equal(isDueWithinDays("2026-12-10", "2026-12-10", 7), true);
  assert.equal(isDueWithinDays("2026-12-16", "2026-12-10", 7), true);
  assert.equal(isDueWithinDays("2026-12-17", "2026-12-10", 7), false);
  assert.equal(isDueWithinDays("2026-12-09", "2026-12-10", 7), false);
  assert.equal(isDueWithinDays("invalid", "2026-12-10", 7), false);
  assert.equal(isDueWithinDays("2026-12-10", "2026-12-10", 0), false);
});


test("matches due-date filters and excludes completed overdue tasks", () => {
  const today = "2026-12-10";
  const task = (dueDate, done = false) => ({ dueDate, done });

  assert.equal(matchesDueDateFilter(task(today), today, "Today"), true);
  assert.equal(matchesDueDateFilter(task("2026-12-16"), today, "Next 7 days"), true);
  assert.equal(matchesDueDateFilter(task("2026-12-17"), today, "Next 7 days"), false);
  assert.equal(matchesDueDateFilter(task("2026-12-09"), today, "Overdue"), true);
  assert.equal(matchesDueDateFilter(task("2026-12-09", true), today, "Overdue"), false);
  assert.equal(matchesDueDateFilter(task("2026-12-09"), today, "Any date"), true);
  assert.equal(matchesDueDateFilter(task("invalid"), today, "Today"), false);
  assert.equal(matchesDueDateFilter(task(today), "invalid", "Today"), false);
  assert.equal(matchesDueDateFilter(null, today, "Today"), false);
  assert.equal(matchesDueDateFilter(task(today), today, "Unknown"), false);
  assert.equal(matchesDueDateFilter(task(today, true), today, "Today"), true);
});
