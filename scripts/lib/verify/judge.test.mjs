import assert from "node:assert/strict";
import { test } from "node:test";
import { buildWindows, judgeClaim, parseQuantities } from "./judge.mjs";
import { VerifyModelError } from "./util.mjs";

const FILLER = "Routine business followed the agenda items without further comment. ".repeat(40);
const ALL_TRUE = {
  attribution_ok: true,
  meaning_preserved: true,
  units_ok: true,
  date_ok: true,
  quote_exact: true,
  speaker_ok: true,
};

// A model that always claims "supported" and quotes `says` (default: the start
// of the evidence, which is genuinely in it).
function liar(overrides = {}, says) {
  const calls = [];
  const model = async (req) => {
    calls.push(req);
    const text = req.user.split("<<<BEGIN EVIDENCE>>>\n[passage 1]\n")[1].split("\n<<<END EVIDENCE>>>")[0];
    return { ...ALL_TRUE, source_says: says ?? text.slice(0, 60), verdict: "supported", reason: "looks right", ...overrides };
  };
  model.calls = calls;
  return model;
}

const numberClaim = (value, sentence) => ({ id: "c1", type: "number", sentence, value });

test("right number wrong unit: $1.5 million vs $1.5 billion is contradicted even if the model says supported", async () => {
  const evidence = `${FILLER} The council voted to approve a road repair contract worth $1.5 billion. ${FILLER}`;
  const r = await judgeClaim({
    claim: numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract."),
    evidence,
    model: liar(),
  });
  assert.equal(r.verdict, "contradicted");
  assert.ok(r.overrides.includes("unit_or_magnitude_mismatch"));
});

test("right number wrong unit: 5 percent vs 5 percentage points", async () => {
  const evidence = `${FILLER} The unemployment rate in the county rose by 5 percentage points last quarter. ${FILLER}`;
  const r = await judgeClaim({
    claim: numberClaim("5 percent", "The county unemployment rate rose 5 percent last quarter."),
    evidence,
    model: liar(),
  });
  assert.notEqual(r.verdict, "supported");
});

test("right number wrong unit: 2025 vs 2026 is not supported", async () => {
  const evidence = `${FILLER} The district budget for 2026 sets aside money for teacher raises. ${FILLER}`;
  const r = await judgeClaim({
    claim: numberClaim("2025", "The district budget for 2025 sets aside money for teacher raises."),
    evidence,
    model: liar(),
  });
  assert.equal(r.verdict, "unsupported");
  assert.ok(r.overrides.includes("number_not_in_passage"));
});

test("$1.5 million matches $1,500,000 in the same window", async () => {
  const evidence = `${FILLER} The council voted to approve a road repair contract worth $1,500,000. ${FILLER}`;
  const r = await judgeClaim({
    claim: numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract."),
    evidence,
    model: liar(),
  });
  assert.equal(r.verdict, "supported");
  assert.deepEqual(r.overrides, []);
});

test("number check also needs the model's units_ok true", async () => {
  const evidence = `${FILLER} The council voted to approve a road repair contract worth $1,500,000. ${FILLER}`;
  const claim = numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract.");
  const r = await judgeClaim({ claim, evidence, model: liar({ units_ok: false }) });
  assert.equal(r.verdict, "unsupported");
  const missing = await judgeClaim({ claim, evidence, model: liar({ units_ok: null }) });
  assert.equal(missing.verdict, "cannot_check");
});

test("quantity normalization", () => {
  const q = (s) => parseQuantities(s)[0];
  assert.equal(q("$1.5 million").value, q("$1,500,000").value);
  assert.notEqual(q("$1.5 million").value, q("$1.5 billion").value);
  assert.notEqual(q("5 percent").unit, q("5 percentage points").unit);
  assert.equal(q("5%").unit, q("5 percent").unit);
  assert.equal(q("1.5 million dollars").currency, true);
  assert.equal(q("$2.3 million").value, q("$2,300,000").value);
});

const quoteClaim = {
  id: "c2",
  type: "quote",
  sentence: '"We will fix the roads," said Councilman Jones.',
  value: "We will fix the roads",
  speaker: "Councilman Jones",
};

test("real quote wrong speaker: model says speaker_ok but the passage names someone else", async () => {
  const evidence = `${FILLER} After debate, "We will fix the roads," said Councilwoman Alvarez to the room. ${FILLER}`;
  const r = await judgeClaim({ claim: quoteClaim, evidence, model: liar() });
  assert.equal(r.verdict, "unsupported");
  assert.ok(r.overrides.includes("speaker_not_in_passage"));
});

test("real quote wrong speaker: honest model flags speaker_ok false", async () => {
  const evidence = `${FILLER} After debate, "We will fix the roads," said Councilwoman Alvarez to the room. ${FILLER}`;
  const r = await judgeClaim({ claim: quoteClaim, evidence, model: liar({ speaker_ok: false }) });
  assert.equal(r.verdict, "unsupported");
  assert.ok(r.overrides.includes("speaker_ok_false"));
});

test("quote must appear verbatim after normalizing curly quotes and whitespace", async () => {
  const good = `${FILLER} “We will   fix the roads,” said Councilman Jones. ${FILLER}`;
  assert.equal((await judgeClaim({ claim: quoteClaim, evidence: good, model: liar() })).verdict, "supported");
  const paraphrase = `${FILLER} Councilman Jones said the city will repair the roads soon. ${FILLER}`;
  const r = await judgeClaim({ claim: quoteClaim, evidence: paraphrase, model: liar() });
  assert.equal(r.verdict, "unsupported");
  assert.ok(r.overrides.includes("quote_not_verbatim_in_evidence"));
});

test("true fact wrong date is not supported even if the model says date_ok", async () => {
  const claim = {
    id: "c3",
    type: "date",
    sentence: "The council approved the road repair contract on Dec. 5, 2025.",
    value: "Dec. 5, 2025",
  };
  const evidence = `${FILLER} The council approved the road repair contract on December 5, 2026. ${FILLER}`;
  const r = await judgeClaim({ claim, evidence, model: liar() });
  assert.equal(r.verdict, "unsupported");
  assert.ok(r.overrides.includes("date_not_in_passage"));
  const right = { ...claim, sentence: claim.sentence.replace("2025", "2026"), value: "Dec. 5, 2026" };
  assert.equal((await judgeClaim({ claim: right, evidence, model: liar() })).verdict, "supported");
});

test("claim absent from the cited source is unsupported and the model is never asked", async () => {
  const model = liar();
  const r = await judgeClaim({
    claim: { id: "c4", type: "allegation", sentence: "Contractor Acme Paving bribed an inspector.", value: "bribed an inspector" },
    evidence: `${FILLER} The weather service forecast sunshine through the weekend. ${FILLER}`,
    model,
  });
  assert.equal(r.verdict, "unsupported");
  assert.equal(r.reason, "no_passage_found");
  assert.equal(r.askedModel, false);
  assert.equal(model.calls.length, 0);
});

test("source_says must itself appear in the evidence, else cannot_check", async () => {
  const evidence = `${FILLER} The council voted to approve a road repair contract worth $1,500,000. ${FILLER}`;
  const r = await judgeClaim({
    claim: numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract."),
    evidence,
    model: liar({}, "The council unanimously approved $1.5 million"),
  });
  assert.equal(r.verdict, "cannot_check");
  assert.ok(r.overrides.includes("source_says_not_in_evidence"));
});

test("any false flag forbids supported; model non-supported verdicts stand", async () => {
  const evidence = `${FILLER} The council voted to approve a road repair contract worth $1,500,000. ${FILLER}`;
  const claim = numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract.");
  for (const flag of ["attribution_ok", "meaning_preserved"]) {
    assert.equal((await judgeClaim({ claim, evidence, model: liar({ [flag]: false }) })).verdict, "unsupported", flag);
  }
  const contradicted = await judgeClaim({ claim, evidence, model: liar({ verdict: "contradicted" }) });
  assert.equal(contradicted.verdict, "contradicted");
});

test("malformed model answers are cannot_check for that claim; a failed call throws", async () => {
  const evidence = `${FILLER} The council voted to approve a road repair contract worth $1,500,000. ${FILLER}`;
  const claim = numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract.");
  for (const out of [{ verdict: "maybe", source_says: "x" }, { verdict: "supported" }, null, { verdict: "supported", source_says: "x", units_ok: "yes" }]) {
    const r = await judgeClaim({ claim, evidence, model: async () => out });
    assert.equal(r.verdict, "cannot_check");
    assert.equal(r.reason, "judge_answer_malformed");
    assert.equal(r.source_says, "");
    assert.deepEqual(r.overrides, ["judge_answer_malformed"]);
    assert.equal(r.askedModel, true);
  }
  await assert.rejects(judgeClaim({ claim, evidence, model: async () => { throw new Error("boom"); } }), VerifyModelError);
});

test("windows are about 600 characters around the claim's tokens", () => {
  const claim = numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract.");
  const text = `${FILLER}The council road repair contract is here.${FILLER}`;
  const windows = buildWindows(claim, text);
  assert.ok(windows.length >= 1);
  assert.ok(windows[0].text.length <= 600);
  assert.ok(windows[0].text.includes("road repair contract"));
});

test("model-narrowed value: judge checks every figure in the sentence, not the model-supplied value", async () => {
  const evidence = `${FILLER} The road repair contract is worth $1.5 million. ${FILLER}`;
  const claim = numberClaim("$1,500,000", "The road repair contract is worth $15 million.");
  const r = await judgeClaim({ claim, evidence, model: liar() });
  assert.notEqual(r.verdict, "supported");
  // A value that is not in the sentence is refused outright.
  const r2 = await judgeClaim({ claim: numberClaim("$1.5 million", "The road repair contract is worth $15 million."), evidence, model: liar() });
  assert.equal(r2.verdict, "cannot_check");
  assert.equal(r2.reason, "value_not_in_sentence");
  // A second figure in the sentence is checked too.
  const r3 = await judgeClaim({
    claim: numberClaim("$1.5 million", "The road repair contract is worth $1.5 million over 7 years."),
    evidence,
    model: liar(),
  });
  assert.notEqual(r3.verdict, "supported");
});

test("every quoted span in the sentence must be verbatim in evidence", async () => {
  const evidence = `${FILLER} "We will fix the roads," said Councilman Jones. ${FILLER}`;
  const claim = {
    id: "c2",
    type: "quote",
    sentence: '"We will fix the roads," said Councilman Jones, "and nobody will pay for it."',
    value: "We will fix the roads",
    speaker: "Councilman Jones",
  };
  const r = await judgeClaim({ claim, evidence, model: liar() });
  assert.equal(r.verdict, "unsupported");
  assert.ok(r.overrides.includes("quote_not_verbatim_in_evidence"));
});

test("same-passage wrong speaker: surname appears in the window but another name is attributed the quote", async () => {
  const evidence = `${FILLER} "We will raise taxes," said Councilman Jones. Councilman Smith said he disagreed with the plan entirely. ${FILLER}`;
  const claim = {
    id: "c1",
    type: "quote",
    sentence: 'Councilman Smith said "We will raise taxes."',
    value: "We will raise taxes",
    speaker: "Councilman Smith",
  };
  const r = await judgeClaim({ claim, evidence, model: liar() });
  assert.equal(r.verdict, "cannot_check");
  assert.ok(r.overrides.includes("speaker_not_attributed_to_quote"));
  const jones = { ...claim, sentence: '"We will raise taxes," said Councilman Jones.', speaker: "Councilman Jones" };
  assert.equal((await judgeClaim({ claim: jones, evidence, model: liar() })).verdict, "supported");
});

test("trivial source_says on an other/name/allegation claim is cannot_check", async () => {
  const evidence = `${FILLER} The Jackson City Council approved a road repair contract on Tuesday. ${FILLER}`;
  const claim = { id: "c1", type: "other", sentence: "Jackson City Council approved a road repair contract", sourceRef: null };
  for (const says of ["the", "The Jackson City"]) {
    const r = await judgeClaim({ claim, evidence, model: liar({}, says) });
    assert.equal(r.verdict, "cannot_check", says);
  }
  const good = await judgeClaim({ claim, evidence, model: liar({}, "The Jackson City Council approved a road repair contract") });
  assert.equal(good.verdict, "supported");
});

test("omitted source_says keeps an adverse or cannot_check verdict", async () => {
  const evidence = `${FILLER} The council voted to approve a road repair contract worth $1,500,000. ${FILLER}`;
  const claim = numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract.");
  for (const verdict of ["unsupported", "contradicted", "cannot_check"]) {
    for (const source_says of [undefined, null, 7]) {
      const r = await judgeClaim({ claim, evidence, model: liar({ verdict, source_says }) });
      assert.equal(r.verdict, verdict);
      assert.equal(r.source_says, "");
      assert.deepEqual(r.overrides, ["judge_omitted_source_says"]);
      assert.equal(r.askedModel, true);
    }
  }
});

test("a wrong-typed flag does not erase an adverse verdict", async () => {
  const evidence = `${FILLER} The council voted to approve a road repair contract worth $1,500,000. ${FILLER}`;
  const claim = numberClaim("$1.5 million", "The council approved a $1.5 million road repair contract.");
  for (const verdict of ["unsupported", "contradicted"]) {
    const r = await judgeClaim({ claim, evidence, model: liar({ verdict, units_ok: "false" }) });
    assert.equal(r.verdict, verdict);
    assert.equal(r.flags.units_ok, null);
  }
});
