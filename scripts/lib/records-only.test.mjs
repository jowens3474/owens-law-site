// Run: node --test scripts/lib/records-only.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  RECORDS_ONLY_BODIES,
  RECORDS_ONLY_RULE,
  recordsOnlyProblems,
  recordsOnlyTopicProblem,
} from "./records-only.mjs";
import { MISSION_PROMPT } from "./mission.mjs";
import { draftProblems } from "./sports-desk-checks.mjs";

const NAME = "Hinds County Economic Development Authority";
const OTHER = "The city council meets Tuesday.";
const MENTION = `The county agenda lists a payment to the ${NAME}.`;

test("every form of the name matches", () => {
  for (const s of [
    NAME,
    "hinds county economic development authority",
    "Hinds   County\nEconomic  Development Authority",
    "the Hinds County EDA board",
    "Hinds County Economic Development District",
    "HCEDA",
    "(hceda)",
    "HCEDA's board",
    "Hinds County's economic development authority",
    "Hinds County\u2019s  Economic Development Authority",
  ]) {
    assert.ok(recordsOnlyTopicProblem(s), s);
  }
});

test("other bodies and general words do not match", () => {
  for (const s of [
    "Madison County Economic Development Authority",
    "MCEDA",
    "Hinds County Board of Supervisors",
    "Hinds County",
    "Mississippi Development Authority",
    "economic development authority",
    "XHCEDA",
    "HCEDAX",
    "Hinds County Edapt",
    "",
    undefined,
  ]) {
    assert.equal(recordsOnlyTopicProblem(s), "", String(s));
  }
});

test("the topic helper names the body and says what to do", () => {
  const p = recordsOnlyTopicProblem("HCEDA budget vote");
  assert.match(p, /^records-only policy: the topic names the Hinds County Economic Development Authority;/);
  assert.match(p, /records only, so choose a different story or replace the item with a different one, keeping the same number of items$/);
});

test("a paragraph reporting the body's own action is a problem", () => {
  const item = `Port lease approved: The ${NAME} board voted Tuesday to lease the site.`;
  for (const isBrief of [true, false]) {
    const problems = recordsOnlyProblems({ body: [OTHER, item], isBrief });
    assert.equal(problems.length, 1);
    assert.match(problems[0], /paragraph 2 reports an action of/);
  }
  for (const s of [
    "HCEDA approved the lease.",
    "HCEDA's board will meet Monday.",
    `The ${NAME} (HCEDA) said it is ready.`,
    "The Hinds County EDA board will vote soon.",
  ]) {
    assert.equal(recordsOnlyProblems({ body: [OTHER, s] }).length, 1, s);
  }
});

test("a payment to the body is not an action of the body", () => {
  const item = `Supervisors meet Monday: The agenda lists a payment to the ${NAME}.`;
  for (const isBrief of [true, false]) {
    assert.deepEqual(recordsOnlyProblems({ body: [OTHER, item], isBrief }), []);
  }
});

test("the full name with its short name in parentheses is one mention", () => {
  const item = `Port lease: The county agenda lists a payment to the ${NAME} (HCEDA).`;
  assert.deepEqual(recordsOnlyProblems({ body: [item], isBrief: true }), []);
});

test("the reversed form of the name matches only for Hinds County", () => {
  assert.ok(recordsOnlyTopicProblem("Economic  Development Authority of Hinds County"));
  assert.equal(recordsOnlyTopicProblem("Economic Development Authority of Madison County"), "");
});

test("headline, summary line and search title are checked", () => {
  for (const [field, label] of [["title", "headline"], ["dek", "summary line"], ["seoTitle", "search title"]]) {
    const problems = recordsOnlyProblems({ [field]: "HCEDA approves a lease", body: [OTHER] });
    assert.equal(problems.length, 1, field);
    assert.match(problems[0], new RegExp(`the ${label} names the ${NAME}`));
  }
});

test("a brief item heading that names the body is a problem", () => {
  const problems = recordsOnlyProblems({
    body: [OTHER, "HCEDA board meets Tuesday: The agenda is posted."],
    isBrief: true,
  });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /the heading of paragraph 2 names/);
});

test("text before a colon that is over 12 words is not a heading", () => {
  const long = "The county agenda for the coming week lists one payment that goes to HCEDA: a fee.";
  assert.deepEqual(recordsOnlyProblems({ body: [OTHER, long] }), []);
});

test("a brief item that names the body twice is a problem", () => {
  const item = `Port study due: ${MENTION} HCEDA will review it.`;
  const problems = recordsOnlyProblems({ body: [OTHER, item], isBrief: true });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /item 2 is about/);
  assert.deepEqual(recordsOnlyProblems({ body: [OTHER, item] }), []);
});

test("a brief may name the body once in an item, the first one included", () => {
  assert.deepEqual(recordsOnlyProblems({ body: [`Supervisors meet Monday: ${MENTION}`, OTHER], isBrief: true }), []);
});

test("a story whose first paragraph names the body is a problem", () => {
  const problems = recordsOnlyProblems({ body: [MENTION, OTHER] });
  assert.equal(problems.length, 1);
  assert.match(problems[0], /the first paragraph names/);
});

test("three paragraphs naming the body is a problem", () => {
  for (const isBrief of [false, true]) {
    const problems = recordsOnlyProblems({ body: [OTHER, MENTION, MENTION, MENTION], isBrief });
    assert.equal(problems.length, 1);
    assert.match(problems[0], /3 paragraphs name/);
  }
});

test("one or two passing mentions deeper in a story are allowed", () => {
  const draft = { title: "Supervisors set the budget", dek: "A vote is Monday.", seoTitle: "Hinds budget" };
  assert.deepEqual(recordsOnlyProblems({ ...draft, body: [OTHER, OTHER, MENTION, OTHER] }), []);
  assert.deepEqual(recordsOnlyProblems({ ...draft, body: [OTHER, MENTION, OTHER, MENTION] }), []);
});

test("a draft about another county's authority is allowed", () => {
  const s = "The Madison County Economic Development Authority voted.";
  assert.deepEqual(recordsOnlyProblems({ title: s, dek: s, seoTitle: "MCEDA vote", body: [s, s, s] }), []);
});

test("missing or malformed fields do not throw", () => {
  assert.deepEqual(recordsOnlyProblems(), []);
  assert.deepEqual(recordsOnlyProblems({ title: 3, body: "HCEDA" }), []);
  assert.deepEqual(recordsOnlyProblems({ body: [null, 4] }), []);
});

test("the sports desk checks carry the policy", () => {
  const ctx = { today: "2026-12-31", sourceTexts: [], readUrls: [], schedules: [], recentSportsTitles: [] };
  const problems = draftProblems({ title: "HCEDA buys a stadium", body: [] }, ctx);
  assert.ok(problems.some((p) => p.startsWith("records-only policy:")));
});

test("the writers' prompt names every listed body", () => {
  for (const body of RECORDS_ONLY_BODIES) {
    assert.ok(RECORDS_ONLY_RULE.includes(body.name), body.name);
    assert.ok(RECORDS_ONLY_RULE.includes(body.short), body.short);
  }
  assert.ok(MISSION_PROMPT.includes(RECORDS_ONLY_RULE));
});
