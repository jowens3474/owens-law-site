// Regression tests for fix cycle 2: checks are chosen from the story SENTENCE,
// never from model-supplied claim fields.
import assert from "node:assert/strict";
import { test } from "node:test";
import { extractClaims, splitSentences } from "./claims.mjs";
import { runGate } from "./gate.mjs";
import { judgeClaim, parseQuantities } from "./judge.mjs";
import { createMemoryStore } from "./memory-store.mjs";
import { SOURCE_URL, makeFetch, makeModel, makeResolve } from "./fakes.mjs";
import { classifyRisk } from "./risk.mjs";

const FILLER = "Routine business followed the agenda items without further comment. ".repeat(40);
const ALL_TRUE = {
  attribution_ok: true,
  meaning_preserved: true,
  units_ok: true,
  date_ok: true,
  quote_exact: true,
  speaker_ok: true,
};

// A model that always answers "supported" and quotes the start of the evidence.
function liar() {
  return async (req) => {
    const text = req.user.split("<<<BEGIN EVIDENCE>>>\n[passage 1]\n")[1].split("\n<<<END EVIDENCE>>>")[0];
    return { ...ALL_TRUE, source_says: text.slice(0, 60), verdict: "supported", reason: "looks right" };
  };
}

const NOW = new Date("2026-12-12T12:00:00Z");
const deps = (source, model, over = {}) => ({
  model,
  store: createMemoryStore(),
  verifierProvider: "verifier-co",
  fetchImpl: makeFetch({ [SOURCE_URL]: { body: source } }),
  resolveImpl: makeResolve({ "city.example.gov": ["93.184.216.34"] }),
  allowHosts: ["city.example.gov"],
  now: () => NOW,
  ...over,
});
const gate = (story, source, model, over) =>
  runGate({
    story: { writerProvider: "writer-co", ...story },
    sources: [{ url: SOURCE_URL }],
    mode: "enforce",
    deps: deps(source, model, over),
  });

// ---- 1. check selection by sentence content ---------------------------------

const reproA = {
  id: "c1",
  type: "other",
  sentence: 'Councilman Jones said, "I will take the money," before the vote passed 5-2.',
};

test("repro A: quote typed other is checked for verbatim quote and the 5-2 figure", async () => {
  const noQuote = `${FILLER} Councilman Jones said he would think about the money before the vote passed 5-2. ${FILLER}`;
  const r1 = await judgeClaim({ claim: reproA, evidence: noQuote, model: liar() });
  assert.notEqual(r1.verdict, "supported");
  assert.ok(r1.overrides.includes("quote_not_verbatim_in_evidence"));
  const noScore = `${FILLER} Councilman Jones said, "I will take the money," before the vote passed 4-3. ${FILLER}`;
  const r2 = await judgeClaim({ claim: reproA, evidence: noScore, model: liar() });
  assert.notEqual(r2.verdict, "supported");
  const good = `${FILLER} Councilman Jones said, "I will take the money," before the vote passed 5-2. ${FILLER}`;
  assert.equal((await judgeClaim({ claim: reproA, evidence: good, model: liar() })).verdict, "supported");
});

test("repro B: month must match, not just digits (November 5 vs December 5)", async () => {
  const claim = { id: "c1", type: "other", sentence: "The council vote was on November 5, 2026." };
  const evidence = `${FILLER} The council vote was on December 5, 2026. ${FILLER}`;
  const r = await judgeClaim({ claim, evidence, model: liar() });
  assert.ok(["contradicted", "unsupported"].includes(r.verdict), r.verdict);
  assert.ok(r.overrides.includes("date_not_in_passage"));
  const right = { ...claim, sentence: "The council vote was on December 5, 2026." };
  assert.equal((await judgeClaim({ claim: right, evidence, model: liar() })).verdict, "supported");
});

test("repro B2: a bare year or a weekday plus date on an untyped claim is date-checked", async () => {
  const evidence = `${FILLER} The vote happened in 2026 after a long delay. ${FILLER}`;
  const y = await judgeClaim({ claim: { id: "c1", type: "other", sentence: "The vote happened in 2025 after a long delay." }, evidence, model: liar() });
  assert.notEqual(y.verdict, "supported");
  const ev2 = `${FILLER} The vote happened on Tuesday, Dec. 5 after a long delay. ${FILLER}`;
  const w = await judgeClaim({ claim: { id: "c1", type: "other", sentence: "The vote happened on Tuesday, Dec. 6 after a long delay." }, evidence: ev2, model: liar() });
  assert.notEqual(w.verdict, "supported");
  const w2 = await judgeClaim({ claim: { id: "c1", type: "other", sentence: "The vote happened on Wednesday the 5th after a long delay." }, evidence: ev2, model: liar() });
  assert.notEqual(w2.verdict, "supported");
});

test("repro C: fifteen million dollars is not supported by $1,500,000", async () => {
  const claim = { id: "c1", type: "other", sentence: "The council approved a road repair contract worth fifteen million dollars." };
  const evidence = `${FILLER} The council approved a road repair contract worth $1,500,000. ${FILLER}`;
  const r = await judgeClaim({ claim, evidence, model: liar() });
  assert.notEqual(r.verdict, "supported");
  const okEvidence = `${FILLER} The council approved a road repair contract worth $15 million. ${FILLER}`;
  assert.equal((await judgeClaim({ claim, evidence: okEvidence, model: liar() })).verdict, "supported");
  const sixteen = { ...claim, sentence: "The council approved a road repair contract worth one point five million dollars." };
  assert.equal((await judgeClaim({ claim: sixteen, evidence, model: liar() })).verdict, "cannot_check");
});

test("number words: normalized to the same magnitude as digits", () => {
  const v = (s) => parseQuantities(s)[0];
  assert.equal(v("fifteen million dollars").value, v("$15 million").value);
  assert.equal(v("fifteen million dollars").currency, true);
  assert.equal(v("two percent").value, 2);
  assert.equal(v("two percent").unit, v("2%").unit);
  assert.equal(v("three people").value, 3);
  assert.equal(v("twenty-one thousand").value, 21000);
  assert.equal(v("one hundred and five").value, 105);
  assert.equal(v("a million dollars").value, 1e6);
  assert.equal(v("half a million dollars").value, 5e5);
  assert.equal(v("ninety-nine").value, 99);
  assert.equal(v("two billion").value, 2e9);
  assert.equal(parseQuantities("No one came.").length, 0);
  assert.equal(parseQuantities("two five million")[0].unparsed, true);
});

test("number words typed other: three people must match the evidence count", async () => {
  const claim = { id: "c1", type: "other", sentence: "Officials said three people were hurt at the depot." };
  const bad = `${FILLER} Officials said five people were hurt at the depot. ${FILLER}`;
  assert.notEqual((await judgeClaim({ claim, evidence: bad, model: liar() })).verdict, "supported");
  const good = `${FILLER} Officials said 3 people were hurt at the depot. ${FILLER}`;
  assert.equal((await judgeClaim({ claim, evidence: good, model: liar() })).verdict, "supported");
});

// ---- 2. speaker derived in code --------------------------------------------

const smithStory = { headline: "Mayor outlines plan", body: '"We will fix the roads," said Councilman Smith.' };
const jonesSource = 'Mayor outlines plan for the city. "We will fix the roads," said Councilman Jones, and the room applauded the plan.';

test("speaker: sentence says Smith, source says Jones; speaker omitted or typed other must not approve", async () => {
  for (const extra of [{ type: "quote" }, { type: "other" }, { type: "quote", speaker: "Councilman Smith" }]) {
    const claims = [
      { type: "other", sentence: smithStory.headline, sourceRef: SOURCE_URL },
      { type: "quote", sentence: smithStory.body, value: "We will fix the roads", sourceRef: SOURCE_URL, ...extra },
    ];
    const r = await gate(smithStory, jonesSource, makeModel({ claims: () => ({ claims }) }));
    assert.notEqual(r.verdict, "approve", JSON.stringify(extra));
    assert.equal(r.release, false);
  }
});

test("speaker: model-supplied speaker that differs from the sentence discards the claim", async () => {
  const story = { headline: "Mayor outlines plan", body: '"We will fix the roads," said Councilman Jones.' };
  const r = await extractClaims({
    story,
    model: async () => ({
      claims: [{ type: "quote", sentence: story.body, value: "We will fix the roads", speaker: "Councilman Smith" }],
    }),
  });
  assert.equal(r.claims.length, 0);
  assert.deepEqual(r.discarded.map((d) => d.reason), ["speaker_mismatch"]);
  assert.ok(r.uncovered.includes(story.body));
});

test("speaker: a quote with no derivable speaker in the sentence is cannot_check", async () => {
  const evidence = `${FILLER} The plan is "a clear disaster for the city budget," said Councilman Jones. ${FILLER}`;
  const claim = { id: "c1", type: "other", speaker: "Councilman Jones", sentence: 'Critics called the plan "a clear disaster for the city budget."' };
  const r = await judgeClaim({ claim, evidence, model: liar() });
  assert.equal(r.verdict, "cannot_check");
  assert.ok(r.overrides.includes("speaker_not_derivable"));
});

// ---- 3. coverage and accusation rules ---------------------------------------

test("coverage: an accusation without digits, quotes or a multi-word name must be covered", async () => {
  const story = { headline: "Budget report released", body: "The mayor lied about the budget. The city has a budget." };
  const r = await extractClaims({
    story,
    model: async () => ({ claims: [{ type: "other", sentence: "The city has a budget." }] }),
  });
  assert.ok(r.uncovered.includes("The mayor lied about the budget."));
});

test("coverage: only listed boilerplate is exempt; short sentences need a claim", async () => {
  const boiler = { headline: "This is a developing story.", body: "This story will be updated." };
  const r = await extractClaims({ story: boiler, model: async () => ({ claims: [] }) });
  assert.deepEqual(r.uncovered, []);
  for (const [headline, body] of [["Mayor resigns", "Ten jobs cut."], ["Plain", "The mayor resigned."]]) {
    const short = await extractClaims({ story: { headline, body }, model: async () => ({ claims: [] }) });
    assert.equal(short.uncovered.length, 2, headline);
  }
  const long = { headline: "Plain", body: "The mayor lied about the budget." };
  const r2 = await extractClaims({ story: long, model: async () => ({ claims: [] }) });
  assert.equal(r2.uncovered.length, 2);
});

test("accusation: the mayor lied about the budget cannot approve even when the classifier says low", async () => {
  const story = { headline: "Budget report released", body: "The mayor lied about the budget. The city has a budget." };
  const source = "Report. The mayor lied about the budget. The city has a budget and it is large enough to matter.";
  const claims = [{ type: "other", sentence: "The city has a budget.", sourceRef: SOURCE_URL }];
  const r = await gate(story, source, makeModel({ claims: () => ({ claims }) }));
  assert.notEqual(r.verdict, "approve");
  assert.equal(r.release, false);
  assert.ok(r.uncovered.includes("The mayor lied about the budget."));
});

test("accusation rule: verb family with a nearby subject is high; a bare verb without subject is not", async () => {
  const low = async () => ({ level: "low", categories: [], reasons: [] });
  for (const body of [
    "The mayor lied about the budget.",
    "Councilman Jones secretly funded the project.",
    "The contractor hid the overruns from the board.",
    "She took money from a vendor, records show.",
    "The director concealed the report.",
    "The commissioner illegally awarded the deal.",
  ]) {
    const r = await classifyRisk({ story: { headline: "Headline", body }, model: low });
    assert.equal(r.level, "high", body);
    assert.ok(r.reasons.includes("rule:accusation") || r.rules.matches.length > 0, body);
  }
  const calm = await classifyRisk({ story: { headline: "Headline", body: "The county board approved the road budget." }, model: low });
  assert.equal(calm.level, "low");
  const hi = await classifyRisk({ story: { headline: "Headline", body: "The mayor lied about the budget." }, model: async () => ({ level: "high" }) });
  assert.equal(hi.level, "high");
});

// ---- 4. sentence splitter ----------------------------------------------------

test("splitter: never splits inside a quoted span", () => {
  assert.deepEqual(splitSentences('"It costs $5. Really," he said.'), ['"It costs $5. Really," he said.']);
  assert.deepEqual(splitSentences("“It costs $5. Really,” he said. Then he left."), ["“It costs $5. Really,” he said.", "Then he left."]);
  assert.deepEqual(splitSentences('He said "Stop." Then he left.'), ['He said "Stop."', "Then he left."]);
});

test("splitter: single capital plus period merges only for known initials patterns", () => {
  assert.deepEqual(splitSentences("Plan B. Mayor Jones took $50,000."), ["Plan B.", "Mayor Jones took $50,000."]);
  assert.deepEqual(splitSentences("J. Smith spoke. U.S. Sen. Lee agreed. Gov. Reeves left on Dec. 5."), [
    "J. Smith spoke.",
    "U.S. Sen. Lee agreed.",
    "Gov. Reeves left on Dec. 5.",
  ]);
  assert.deepEqual(splitSentences("Mayor John F. Kennedy Jr. arrived. It ended."), ["Mayor John F. Kennedy Jr. arrived.", "It ended."]);
  assert.deepEqual(splitSentences("Rep. J. K. Rowling met Dr. Lee at St. Paul. Then they left."), [
    "Rep. J. K. Rowling met Dr. Lee at St. Paul.",
    "Then they left.",
  ]);
});

// ---- guard against over-holding ---------------------------------------------

test("guard: an honest routine story with a figure, a date, a quote and a plain fact still approves", async () => {
  const story = {
    headline: "Council approves road repair contract",
    body: [
      "The Jackson City Council approved a $1.5 million road repair contract.",
      "The vote took place on December 5, 2026.",
      'Councilman Jones said, "We will fix the roads."',
      "Crews will begin work on the east side first.",
    ].join(" "),
  };
  const source =
    "City Council Minutes. Crews will begin work on the east side first. The Jackson City Council approved a $1,500,000 road repair contract. " +
    'The vote took place on December 5, 2026. Councilman Jones said, "We will fix the roads."';
  const claims = [
    { type: "other", sentence: story.headline, sourceRef: SOURCE_URL },
    { type: "number", sentence: "The Jackson City Council approved a $1.5 million road repair contract.", value: "$1.5 million", sourceRef: SOURCE_URL },
    { type: "date", sentence: "The vote took place on December 5, 2026.", value: "December 5, 2026", sourceRef: SOURCE_URL },
    { type: "quote", sentence: 'Councilman Jones said, "We will fix the roads."', value: "We will fix the roads", speaker: "Councilman Jones", sourceRef: SOURCE_URL },
    { type: "other", sentence: "Crews will begin work on the east side first.", sourceRef: SOURCE_URL },
  ];
  // An honest judge quotes the evidence sentence that best overlaps the claim.
  const honest = (claim, evidence) => {
    const words = new Set(claim.sentence.toLowerCase().match(/[a-z]{4,}/g));
    const body = evidence.replace(/^\[passage 1\]\n/, "");
    const best = body
      .split(/(?<=[.!?"])\s+/)
      .map((s) => ({ s, n: (s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => words.has(w)).length }))
      .sort((a, b) => b.n - a.n)[0].s;
    return { ...ALL_TRUE, source_says: best, verdict: "supported", reason: "quoted the matching sentence" };
  };
  const r = await gate(story, source, makeModel({ claims: () => ({ claims }), judge: honest }));
  assert.equal(r.verdict, "approve",JSON.stringify([r.reasons, r.claims.map((c) => [c.id, c.verdict, c.reason])]));
  assert.equal(r.release, true);
});
