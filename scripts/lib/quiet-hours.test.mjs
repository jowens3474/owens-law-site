// Run with: node --test scripts/lib/quiet-hours.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chicagoParts,
  isQuietHours,
  postableDates,
  QUIET_START_HOUR,
  QUIET_END_HOUR,
} from "./quiet-hours.mjs";

const at = (iso) => new Date(iso);

test("constants", () => {
  assert.equal(QUIET_START_HOUR, 21);
  assert.equal(QUIET_END_HOUR, 7);
});

test("winter (CST) boundaries", () => {
  assert.equal(isQuietHours(at("2026-12-19T02:59:00Z")), false); // 8:59 p.m.
  assert.equal(isQuietHours(at("2026-12-19T03:00:00Z")), true); // 9:00 p.m.
  assert.equal(isQuietHours(at("2026-12-19T12:59:00Z")), true); // 6:59 a.m.
  assert.equal(isQuietHours(at("2026-12-19T13:00:00Z")), false); // 7:00 a.m.
});

test("summer (CDT) boundaries", () => {
  assert.equal(isQuietHours(at("2026-07-01T11:59:00Z")), true); // 6:59 a.m.
  assert.equal(isQuietHours(at("2026-07-01T12:00:00Z")), false); // 7:00 a.m.
  assert.equal(isQuietHours(at("2026-07-02T02:00:00Z")), true); // 9:00 p.m.
});

test("midnight Chicago is hour 0 and quiet", () => {
  const d = at("2026-12-19T06:00:00Z");
  assert.equal(chicagoParts(d).hour, 0);
  assert.equal(chicagoParts(d).isoDate, "2026-12-19");
  assert.equal(isQuietHours(d), true);
});

test("late evening Chicago that is already the next UTC day", () => {
  assert.equal(chicagoParts(at("2026-12-19T04:30:00Z")).isoDate, "2026-12-18");
});

test("postableDates across a year boundary", () => {
  assert.deepEqual(postableDates(at("2027-01-01T13:00:00Z")), ["2027-01-01", "2026-12-31"]);
});

test("postableDates on DST-change days", () => {
  assert.deepEqual(postableDates(at("2026-11-01T13:00:00Z")), ["2026-11-01", "2026-10-31"]);
  assert.deepEqual(postableDates(at("2026-03-08T13:00:00Z")), ["2026-03-08", "2026-03-07"]);
});
