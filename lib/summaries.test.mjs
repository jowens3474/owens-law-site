import assert from "node:assert";
import { SUMMARIES, checkSummaries, summaryFor } from "./summaries.ts";

const known = (s) => s === "a";
const ok = (n = 2) => ({
  points: Array.from({ length: n }, (_, i) => `point ${i}`),
  editor: "Editor",
  checked: "2026-12-20",
});

// ships empty
assert.deepEqual(SUMMARIES, {});

// empty map passes
checkSummaries({}, known);

// unknown slug throws, naming it
assert.throws(() => checkSummaries({ zzz: ok() }, known), /unknown slug: zzz/);

// point count bounds
assert.throws(() => checkSummaries({ a: ok(1) }, known), /needs 2 to 4 points: a/);
assert.throws(() => checkSummaries({ a: ok(5) }, known), /needs 2 to 4 points: a/);
checkSummaries({ a: ok(2) }, known);
checkSummaries({ a: ok(4) }, known);

// blank editor, bad date, blank point
assert.throws(() => checkSummaries({ a: { ...ok(), editor: "  " } }, known), /blank editor: a/);
assert.throws(() => checkSummaries({ a: { ...ok(), checked: "12/20/2026" } }, known), /bad checked date: a/);
assert.throws(() => checkSummaries({ a: { ...ok(), points: ["x", " "] } }, known), /blank point: a/);

// lookup
assert.equal(summaryFor("missing"), null);
assert.equal(summaryFor("constructor"), null);
assert.equal(summaryFor("a", { a: ok() }).editor, "Editor");

console.log("summaries: ok");
