// Run with: node --test scripts/status-report-outcome.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  SKIPPED_VERDICT,
  outcomeFromText,
  outcomeFromAnnotations,
  summarizeDesk,
  renderDesks,
} from "./status-report.mjs";

test("outcomeFromText reads a RUN_OUTCOME line", () => {
  assert.equal(outcomeFromText('x\nRUN_OUTCOME {"outcome":"skipped_unconfigured","desk":"Social"}\ny'), "skipped_unconfigured");
  assert.equal(outcomeFromText('RUN_OUTCOME {"outcome":"published"}'), "published");
});

test("outcomeFromText falls back to the keyword and otherwise returns null", () => {
  assert.equal(outcomeFromText("Social: skipped_unconfigured"), "skipped_unconfigured");
  assert.equal(outcomeFromText("all good"), null);
  assert.equal(outcomeFromText(undefined), null);
  assert.equal(outcomeFromText("RUN_OUTCOME {not json"), null);
});

test("outcomeFromAnnotations checks title and message", () => {
  assert.equal(outcomeFromAnnotations([{ title: "Instagram: skipped_unconfigured", message: "no work" }]), "skipped_unconfigured");
  assert.equal(outcomeFromAnnotations([{ title: "", message: "other" }]), null);
  assert.equal(outcomeFromAnnotations(null), null);
});

const NOW = Date.parse("2026-12-12T18:00:00Z");
const run = {
  id: 1,
  status: "completed",
  conclusion: "success",
  event: "schedule",
  created_at: "2026-12-12T15:00:00Z",
  run_started_at: "2026-12-12T15:00:00Z",
  updated_at: "2026-12-12T15:02:00Z",
  html_url: "https://example.test/run/1",
};
const base = {
  label: "Social",
  cronExprs: ["0 14 * * *"],
  // The window reaches back past yesterday's slot, so it needs a run too.
  runs: [
    run,
    { ...run, id: 0, created_at: "2026-12-11T15:00:00Z", run_started_at: "2026-12-11T15:00:00Z", updated_at: "2026-12-11T15:02:00Z" },
  ],
  nowMs: NOW,
  windowStartMs: NOW - 26 * 3600000,
  graceMs: 12 * 3600000,
};

test("a green run is ok without an outcome", () => {
  const r = summarizeDesk(base);
  assert.equal(r.verdict, "ok");
  assert.match(r.line, /^- Social: ok\./);
});

test("a green run that reported skipped_unconfigured is SKIPPED (not configured), not ok", () => {
  const r = summarizeDesk({ ...base, outcome: "skipped_unconfigured" });
  assert.equal(r.verdict, SKIPPED_VERDICT);
  assert.match(r.line, /^- Social: SKIPPED \(not configured\)\./);
  assert.ok(!/: ok\./.test(r.line));
});

test("other outcomes leave ok alone, and a failure is never masked by an outcome", () => {
  assert.equal(summarizeDesk({ ...base, outcome: "published" }).verdict, "ok");
  const failed = summarizeDesk({ ...base, runs: [{ ...run, conclusion: "failure" }, base.runs[1]], outcome: "skipped_unconfigured" });
  assert.equal(failed.verdict, "FAILED");
});

test("renderDesks counts skipped desks and leaves the line unchanged when there are none", () => {
  const ok = summarizeDesk(base);
  const skipped = summarizeDesk({ ...base, label: "Instagram", outcome: "skipped_unconfigured" });
  const withSkip = renderDesks([ok, skipped], base.graceMs).join("\n");
  assert.match(withSkip, /1 ok,/);
  assert.match(withSkip, /1 SKIPPED \(not configured\) \(Instagram\)/);
  const without = renderDesks([ok], base.graceMs).join("\n");
  assert.ok(!/SKIPPED/.test(without));
  assert.match(without, /0 cancelled\./);
});
