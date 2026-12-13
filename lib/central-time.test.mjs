// Run with: node --test lib/central-time.test.mjs
// Checks the whole-day count the trash and schools pages share.
import { test } from "node:test";
import assert from "node:assert/strict";
import { daysBetween } from "./central-time.ts";

test("daysBetween counts whole calendar days, signed, across month and year ends", () => {
  assert.equal(daysBetween("2026-12-12", "2026-12-12"), 0);
  assert.equal(daysBetween("2026-12-12", "2026-12-25"), 13);
  assert.equal(daysBetween("2026-12-26", "2027-01-01"), 6);
  assert.equal(daysBetween("2027-01-01", "2026-12-26"), -6);
  assert.equal(daysBetween("2028-02-28", "2028-03-01"), 2);
});

test("daysBetween is not thrown off by the March and November clock changes", () => {
  assert.equal(daysBetween("2027-03-13", "2027-03-15"), 2);
  assert.equal(daysBetween("2026-11-01", "2026-11-02"), 1);
});
