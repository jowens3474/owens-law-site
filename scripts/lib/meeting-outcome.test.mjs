// Run with: node --test scripts/lib/meeting-outcome.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { decideOutcome } from "./meeting-outcome.mjs";

test("no videos to process is ok (exit 0)", () => {
  const r = decideOutcome({ attempted: 0, succeeded: 0, failed: 0 });
  assert.equal(r.status, "no_new_videos");
  assert.equal(r.exitCode, 0);
});

test("every attempt failed is a failure (exit 1)", () => {
  const r = decideOutcome({ attempted: 2, succeeded: 0, failed: 2 });
  assert.equal(r.status, "all_failed");
  assert.equal(r.exitCode, 1);
  assert.match(r.message, /All 2 attempted/);
});

test("a single failed attempt is a failure", () => {
  assert.equal(decideOutcome({ attempted: 1, succeeded: 0, failed: 1 }).exitCode, 1);
});

test("partial success stays green", () => {
  const r = decideOutcome({ attempted: 2, succeeded: 1, failed: 1 });
  assert.equal(r.status, "partial");
  assert.equal(r.exitCode, 0);
});

test("all succeeded is ok", () => {
  const r = decideOutcome({ attempted: 2, succeeded: 2, failed: 0 });
  assert.equal(r.status, "ok");
  assert.equal(r.exitCode, 0);
});

test("a video skipped as still live is not a failure", () => {
  assert.equal(decideOutcome({ attempted: 1, succeeded: 1, failed: 0 }).exitCode, 0);
});
