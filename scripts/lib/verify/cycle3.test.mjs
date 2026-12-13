// Regression tests for fix cycle 3: coverage of short sentences, verified
// fields, single-entry-point normalization, extra risk terms, score order.
import assert from "node:assert/strict";
import { test } from "node:test";
import { runGate } from "./gate.mjs";
import { judgeClaim } from "./judge.mjs";
import { createMemoryStore } from "./memory-store.mjs";
import { SOURCE_URL, makeFetch, makeModel, makeResolve } from "./fakes.mjs";
import { applyRules } from "./risk.mjs";
import { quoteSpans } from "./signals.mjs";
import { normalizeText, storyProblem, storyText } from "./util.mjs";

const ALL_TRUE = { attribution_ok: true, meaning_preserved: true, units_ok: true, date_ok: true, quote_exact: true, speaker_ok: true };
const says = (text) => async () => ({ ...ALL_TRUE, source_says: text, verdict: "supported", reason: "ok" });
const FILLER = "Routine business followed the agenda items without further comment. ".repeat(40);

test("fields: summary, dek, array body and title (empty headline) are all read", () => {
  const t = storyText({ headline: "", title: "T one", summary: "S two", dek: "D three", description: "E four", body: ["B five.", "B six."] });
  for (const w of ["T one", "S two", "D three", "E four", "B five.", "B six."]) assert.ok(t.includes(w), w);
});

test("fields: unknown text field or malformed body is a story problem", () => {
  assert.equal(storyProblem({ headline: "H", body: "B", sidebar: "Mayor took cash" }), "unverified_field");
  assert.equal(storyProblem({ headline: "H", body: { x: 1 } }), "malformed_story");
  assert.equal(storyProblem({ headline: "H", body: ["ok", 3] }), "malformed_story");
  assert.equal(storyProblem({ headline: "H", body: ["ok"], slug: "a-b", writerProvider: "w", revision: 0 }), null);
});

test("fields: the gate holds a story with an unverified field", async () => {
  const r = await runGate({
    story: { headline: "H", body: "B", sidebar: "x y", writerProvider: "writer-co" },
    sources: [{ url: SOURCE_URL }],
    mode: "enforce",
    deps: {
      model: makeModel(),
      store: createMemoryStore(),
      verifierProvider: "verifier-co",
      fetchImpl: makeFetch({ [SOURCE_URL]: { body: "x" } }),
      resolveImpl: makeResolve({ "city.example.gov": ["93.184.216.34"] }),
      allowHosts: ["city.example.gov"],
      now: () => new Date("2026-12-12T12:00:00Z"),
    },
  });
  assert.equal(r.verdict, "hold");
  assert.deepEqual(r.reasons, ["unverified_field"]);
});

test("normalization: quotes, zero-width, bidi and non-ASCII digits fold", () => {
  assert.equal(normalizeText("«a» „b“ ＂c＂ ``d'' “e”"), '"a" "b" "c" "d" "e"');
  assert.equal(normalizeText("M​ay ‮9"), "May 9");
  assert.equal(normalizeText("٩-٠ ４０００ ９９"), "9-0 4000 99");
  assert.equal(quoteSpans("«We will take it,» said Jones.").length, 1);
});

test("risk: missed terms are high risk", () => {
  for (const t of [
    "Smith pleaded no contest.", "Smith faces charges.", "Smith was jailed.", "Smith was booked into the county jail.",
    "Smith was found dead.", "Jane Doe was pronounced dead.", "Smith was shot.", "Smith was stabbed.",
    "The man was hospitalized.", "Smith is a registered sex offender.", "Smith was cited for DUI.",
    "The FBI is probing the department.", "Smith was investigated by the FBI.", "Smith was dismissed.",
    "Smith was removed from office.", "Smith was disciplined.", "The coach was put on leave.",
    "Smith falsely claimed it was done.", "Smith profited from the deal.", "Smith misspent funds.",
    "Smith admitted wrongdoing.", "Smith tested positive.", "The student, 16, was suspended.",
    "A 15 year old boy was hit.", "A sixteen-year-old girl was hurt.",
  ]) assert.ok(applyRules(t).matches.length > 0, t);
  assert.equal(applyRules("The council met on Tuesday to discuss paving.").matches.length, 0);
});

test("score order: 2-5 does not support 5-2", async () => {
  const claim = { id: "c1", type: "other", sentence: "The vote passed 2-5." };
  const r = await judgeClaim({ claim, evidence: `${FILLER} The vote passed 5-2. ${FILLER}`, model: says("The vote passed 5-2.") });
  assert.notEqual(r.verdict, "supported");
  assert.ok(r.overrides.includes("pair_order_mismatch"));
  const ok = await judgeClaim({ claim: { ...claim, sentence: "The vote passed 5-2." }, evidence: `${FILLER} The vote passed 5-2. ${FILLER}`, model: says("The vote passed 5-2.") });
  assert.equal(ok.verdict, "supported");
});

test("short true sentence can be supported with a short source_says", async () => {
  const claim = { id: "c1", type: "other", sentence: "Mayor resigns." };
  const evidence = `${FILLER} Mayor resigns. ${FILLER}`;
  const r = await judgeClaim({ claim, evidence, model: says("Mayor resigns.") });
  assert.equal(r.verdict, "supported");
});
