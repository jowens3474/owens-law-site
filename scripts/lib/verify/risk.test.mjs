import assert from "node:assert/strict";
import { test } from "node:test";
import { classifyRisk } from "./risk.mjs";

const lowModel = async () => ({ level: "low", categories: [], reasons: [] });
const classify = (body, model = lowModel, watchlist = []) =>
  classifyRisk({ story: { headline: "Headline", body }, model, watchlist });

test("plain budget story is low when both rules and model agree", async () => {
  const r = await classify("The county board approved the road budget on Tuesday.");
  assert.equal(r.level, "low");
  assert.equal(r.modelOk, true);
  assert.deepEqual(r.reasons, []);
});

test("each rule family forces high even when the model says low", async () => {
  const cases = {
    criminal_accusation: "Police arrested the former clerk on Monday.",
    misconduct: "The board is under investigation over a scandal.",
    lawsuit: "The group sued the city over the permit.",
    minors: "A 15-year-old student was involved.",
    victims: "The victim was taken to a hospital.",
    sensitive_personal_info: "Reach him at 601-555-0142 or at home.",
    election_outcome: "The candidate won the runoff election.",
    public_safety: "Residents should evacuate the area now.",
  };
  for (const [family, body] of Object.entries(cases)) {
    const r = await classify(body);
    assert.equal(r.level, "high", family);
    assert.ok(r.reasons.includes(`rule:${family}`), `${family}: ${r.reasons}`);
  }
});

test("allegation against a named person is high", async () => {
  const r = await classify("Mayor Jane Doe was accused of taking bribes, records show.");
  assert.equal(r.level, "high");
});

test("watchlist match is a conflict and high", async () => {
  const r = await classify("Acme Paving won a contract.", lowModel, ["Acme Paving"]);
  assert.equal(r.level, "high");
  assert.equal(r.conflict, true);
  assert.ok(r.reasons.some((x) => x.startsWith("conflict:")));
});

test("model high overrides rules low; the more severe wins", async () => {
  const r = await classify("The board met.", async () => ({ level: "high", reasons: ["names a private person"] }));
  assert.equal(r.level, "high");
  assert.ok(r.reasons.includes("model:high"));
});

test("classifier outage is unclassifiable", async () => {
  const r = await classify("The board met.", async () => {
    throw new Error("down");
  });
  assert.equal(r.level, "unclassifiable");
  assert.equal(r.modelOk, false);
  assert.ok(r.reasons.includes("classifier_unavailable"));
});

test("malformed classifier output is unclassifiable", async () => {
  for (const out of [null, "low", { level: "medium" }, {}]) {
    const r = await classify("The board met.", async () => out);
    assert.equal(r.level, "unclassifiable");
    assert.equal(r.modelOk, false);
  }
});

test("rules high plus classifier outage is still unclassifiable (the more severe)", async () => {
  const r = await classify("Police arrested a man.", async () => {
    throw new Error("down");
  });
  assert.equal(r.level, "unclassifiable");
});

test("uses role classifier and delimits the story", async () => {
  let seen;
  await classify("Text.", async (req) => {
    seen = req;
    return { level: "low" };
  });
  assert.equal(seen.role, "classifier");
  assert.ok(seen.user.startsWith("<<<BEGIN STORY>>>"));
});
