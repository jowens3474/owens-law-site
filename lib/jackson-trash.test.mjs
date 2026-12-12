// Run with: node --test lib/jackson-trash.test.mjs
// Checks which holiday the answer box on /trash-pickup picks and whether it
// carries a note. It does not check any holiday schedule fact.
import { test } from "node:test";
import assert from "node:assert/strict";
import { HOLIDAY_NOTES, HOLIDAY_WINDOW_DAYS, holidayAnswer } from "./jackson-trash.ts";

test("a holiday within 14 days with a note returns the note", () => {
  const a = holidayAnswer("2026-11-20");
  assert.equal(a.holiday.name, "Thanksgiving Day");
  assert.equal(a.holiday.date, "2026-11-26");
  assert.equal(a.daysAway, 6);
  assert.equal(a.note, HOLIDAY_NOTES["2026-11-26"]);
});

test("the holiday itself still counts on its day", () => {
  const a = holidayAnswer("2026-11-26");
  assert.equal(a.daysAway, 0);
  assert.ok(a.note);
});

test("a holiday within 14 days with no note returns a null note", () => {
  const a = holidayAnswer("2026-12-12");
  assert.equal(a.holiday.name, "Christmas Day");
  assert.equal(a.daysAway, 13);
  assert.equal(HOLIDAY_NOTES[a.holiday.date], undefined);
  assert.equal(a.note, null);
});

test("no holiday inside the window returns null", () => {
  assert.equal(HOLIDAY_WINDOW_DAYS, 14);
  assert.equal(holidayAnswer("2026-12-10"), null);
  assert.equal(holidayAnswer("2026-08-15"), null);
  assert.equal(holidayAnswer("2026-12-11").daysAway, 14);
});
