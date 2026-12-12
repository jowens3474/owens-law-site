// Run with: node --test scripts/lib/run-outcome.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { reportOutcome, exitCodeFor, OUTCOMES } from "./run-outcome.mjs";

function run(outcome, detail, env = {}) {
  const lines = [];
  const files = [];
  const code = reportOutcome(outcome, detail, {
    env,
    out: (l) => lines.push(l),
    append: (f, t) => files.push([f, t]),
  });
  return { code, lines, files };
}

test("exit codes: only failed is non-zero", () => {
  for (const o of OUTCOMES) assert.equal(exitCodeFor(o), o === "failed" ? 1 : 0, o);
});

test("prints a parseable RUN_OUTCOME line", () => {
  const { lines } = run("published", { desk: "Social", count: 2 });
  const line = lines.find((l) => l.startsWith("RUN_OUTCOME "));
  assert.deepEqual(JSON.parse(line.slice("RUN_OUTCOME ".length)), { outcome: "published", desk: "Social", count: 2 });
});

test("skipped_unconfigured: exit 0, warning annotation, summary and output", () => {
  const { code, lines, files } = run(
    "skipped_unconfigured",
    { desk: "Instagram", reason: "IG_USER_ID missing" },
    { GITHUB_STEP_SUMMARY: "/s", GITHUB_OUTPUT: "/o" },
  );
  assert.equal(code, 0);
  assert.ok(lines.some((l) => l.startsWith("::warning ") && l.includes("skipped_unconfigured")));
  assert.deepEqual(files.find(([f]) => f === "/o"), ["/o", "outcome=skipped_unconfigured\n"]);
  const summary = files.find(([f]) => f === "/s")[1];
  assert.match(summary, /Instagram: SKIPPED \(not configured\)/);
  assert.match(summary, /IG_USER_ID missing/);
});

test("failed: exit 1 with an error annotation", () => {
  const { code, lines } = run("failed", "boom");
  assert.equal(code, 1);
  assert.ok(lines.some((l) => l.startsWith("::error ")));
});

test("no summary or output files when the env vars are unset", () => {
  const { files } = run("sent", {});
  assert.equal(files.length, 0);
});

test("healthy outcomes emit no annotation", () => {
  for (const o of ["published", "sent", "nothing_to_do", "held"]) {
    assert.ok(!run(o, {}).lines.some((l) => l.startsWith("::")), o);
  }
});

test("free text cannot start a workflow command", () => {
  const { lines } = run("skipped_unconfigured", { reason: "x\n::set-output name=a::b" });
  assert.ok(lines.every((l) => !l.startsWith("::set-output")));
});

test("an unknown outcome throws", () => {
  assert.throws(() => run("great", {}), /unknown outcome/);
});
