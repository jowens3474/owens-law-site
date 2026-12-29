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
  // MLK Day 2027 (Jan. 18) has no note. Christmas 2026 had none when this test was
  // first written; it gained one on Dec. 12 (see the note-present test below).
  const a = holidayAnswer("2027-01-10");
  assert.equal(a.holiday.name, "Martin Luther King Jr. Day");
  assert.equal(a.daysAway, 8);
  assert.equal(HOLIDAY_NOTES[a.holiday.date], undefined);
  assert.equal(a.note, null);
});

test("Christmas 2026 shows the city's announced schedule in the card line, its Dec. 18 check date and the city source", () => {
  const a = holidayAnswer("2026-12-12");
  assert.equal(a.holiday.name, "Christmas Day");
  assert.equal(a.daysAway, 13);
  assert.equal(a.note.checked, "2026-12-18");
  assert.ok(a.note.sources.some((s) => s.url.startsWith("https://jacksonms.gov/")));
  assert.match(a.note.text[0], /Tuesday, Dec\. 29/);
  assert.ok(!a.note.text.some((t) => /had not announced/.test(t)));
});

test("no holiday inside the window returns null", () => {
  assert.equal(HOLIDAY_WINDOW_DAYS, 14);
  assert.equal(holidayAnswer("2026-12-10"), null);
  assert.equal(holidayAnswer("2026-08-15"), null);
  assert.equal(holidayAnswer("2026-12-11").daysAway, 14);
});

test("New Year’s Day 2027 gives the city rule and the Dec. 29 check, with no outside source and no date stated as the city’s", () => {
  const a = holidayAnswer("2026-12-26");
  assert.equal(a.holiday.date, "2027-01-01");
  assert.equal(a.daysAway, 6);
  assert.equal(a.note.checked, "2026-12-29");
  assert.ok(a.note.text.some((t) => /had not posted/.test(t)));
  assert.ok(a.note.text.some((t) => /standing rule/.test(t)));
  assert.ok(!a.note.text.some((t) => /Precedent|WLBT/.test(t)));
  assert.ok(a.note.sources.every((s) => s.url.startsWith("https://jacksonms.gov/")));
  // The only makeup date in the note is the conditional one drawn from the city's
  // own Christmas announcement, and the note says the city has not confirmed it.
  const dated = a.note.text.filter((t) => /Jan\. [2-9]/.test(t));
  assert.equal(dated.length, 1);
  assert.match(dated[0], /If it does the same this week/);
  assert.match(dated[0], /The city has not said so\./);
});
