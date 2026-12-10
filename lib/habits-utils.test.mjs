import test from "node:test";
import assert from "node:assert/strict";
import { createHabit, getHabitStats, isValidHabitDate, sanitizeHabits, summarizeHabits, toggleHabitCheckIn } from "./habits-utils.mjs";
const habit = { id:"read", name:"Read 10 pages", color:"green", days:[1,2,3,4,5,6,0], checkIns:["2026-12-08","2026-12-09"], createdAt:"2026-12-01" };
test("validates real calendar dates",()=>{assert.equal(isValidHabitDate("2026-02-28"),true);assert.equal(isValidHabitDate("2026-02-30"),false);});
test("creates habits with normalized name and schedule",()=>{assert.deepEqual(createHabit({id:"x",name:" Read ",days:[2,1],createdAt:"2026-12-10"}),{id:"x",name:"Read",days:[1,2],color:"green",checkIns:[],createdAt:"2026-12-10"});});
test("rejects invalid habit schedules and colors",()=>{assert.equal(createHabit({id:"x",name:"Read",days:[],createdAt:"2026-12-10"}),null);assert.equal(createHabit({id:"x",name:"Read",days:[1,1],createdAt:"2026-12-10"}),null);assert.equal(createHabit({id:"x",name:"Read",color:"red",createdAt:"2026-12-10"}),null);});
test("sanitizes corrupt storage and duplicate ids",()=>{assert.deepEqual(sanitizeHabits([habit,habit,null,{...habit,days:[8]}]),[habit]);});
test("check-in toggles idempotently and rejects dates before creation",()=>{const next=toggleHabitCheckIn(habit,"2026-12-10");assert.ok(next.checkIns.includes("2026-12-10"));assert.equal(toggleHabitCheckIn(habit,"2026-11-30"),null);assert.ok(!toggleHabitCheckIn(next,"2026-12-10").checkIns.includes("2026-12-10"));});
test("calculates current and best streaks while respecting schedule",()=>{const h={...habit,days:[1,2,3,4,5,6,0],checkIns:["2026-12-07","2026-12-08","2026-12-09"]};const stats=getHabitStats(h,"2026-12-10");assert.equal(stats.currentStreak,3);assert.equal(stats.bestStreak,3);});
test("skips unscheduled days when calculating a streak",()=>{const h={...habit,days:[1,3,5],checkIns:["2026-12-07","2026-12-09"]};assert.equal(getHabitStats(h,"2026-12-10").currentStreak,2);});
test("summarizes today's scheduled completion",()=>{const h={...habit,days:[4],checkIns:["2026-12-10"]};assert.deepEqual(summarizeHabits([h],"2026-12-10"),{total:1,dueToday:1,completedToday:1,completionRate:100,currentStreak:1,checkInsLast7:1});});

test("best streak includes check-ins older than one year",()=>{const h={...habit,createdAt:"2024-01-01",checkIns:["2025-01-01","2025-01-02","2025-01-03"]};assert.equal(getHabitStats(h,"2026-12-10").bestStreak,3);});
