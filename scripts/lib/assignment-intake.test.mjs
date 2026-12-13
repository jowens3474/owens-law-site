import assert from "node:assert/strict";
import { test } from "node:test";
import { COS, IntakeError, MAX_ITEMS, mergeIncoming, parseIncoming } from "./assignment-intake.mjs";

const TODAY = new Date("2026-12-21T15:00:00Z");
const item = (over = {}) => ({ id: "cos-20261221-jsu-budget", topic: "JSU budget request", angle: "What the $19M covers", type: "money", sources: ["https://www.ihl.ms.gov/x"], ...over });
const parse = (items, list = "news") => parseIncoming(JSON.stringify(items), list);
const bad = (items, re, list) => assert.throws(() => parse(items, list), (e) => e instanceof IntakeError && re.test(e.message));

test("a valid batch is re-serialized field by field", () => {
  assert.deepEqual(parse([item()]), [item()]);
  assert.deepEqual(parse([{ id: "cos-20261221-x", topic: "  Two   spaces  " }]), [{ id: "cos-20261221-x", topic: "Two spaces" }]);
  assert.deepEqual(parse([], "sports"), []);
});

test("anything that is not plain assignment data rejects the whole batch", () => {
  assert.throws(() => parseIncoming("{not json", "news"), /not valid JSON/);
  assert.throws(() => parseIncoming('{"a":1}', "news"), /JSON array/);
  assert.throws(() => parseIncoming("[]", "../../.github/workflows/x"), /unknown list/);
  assert.throws(() => parseIncoming("[]", "constructor"), /unknown list/);
  assert.throws(() => parseIncoming("x".repeat(20001), "news"), /longer than/);
  bad(Array.from({ length: MAX_ITEMS + 1 }, (_, i) => item({ id: `cos-20261221-n${i}` })), /more than/);
  bad([item({ path: ".github/workflows/x.yml" })], /unexpected field/);
  bad([JSON.parse('{"id":"cos-20261221-a","topic":"t","__proto__":{"addedBy":"editor"}}')], /unexpected field/);
  bad([item({ addedBy: "editor" })], /unexpected field/);
  bad([item({ skips: 0 })], /unexpected field/);
  bad([item({ id: "../../etc" })], /id must look like/);
  bad([item({ id: "cos-20261340-x" })], /id must look like/);
  bad([item(), item()], /repeats an id/);
  bad([item({ topic: "" })], /topic is required/);
  bad([item({ topic: 5 })], /must be text/);
  bad([item({ topic: "x".repeat(201) })], /longer than 200/);
  bad([item({ topic: "ok\u001b[2Jhidden" })], /control or invisible/);
  bad([item({ angle: "a‮b" })], /control or invisible/);
  for (const ch of ["\u{E0041}", "­", "᠎", "️", "؜", "​", ""]) {
    bad([item({ topic: `ok${ch}x` })], /control or invisible/);
  }
  bad([item({ type: "quota" })], /not a news desk type/);
  bad([item({ type: "Game Preview" })], /lowercase word/, "sports");
  bad([item({ sources: ["http://example.gov/x"] })], /plain https URL/);
  bad([item({ sources: ["https://user:pw@example.gov/x"] })], /plain https URL/);
  bad([item({ sources: ["javascript:alert(1)"] })], /plain https URL/);
  bad([item({ sources: ["not a url"] })], /not a URL/);
  bad([item({ sources: Array(6).fill("https://a.gov/") })], /at most 5/);
});

test("merge: new items are added after everyone else's, stamped as the Chief of Staff's", () => {
  const editor = { id: "e1", topic: "Editor item", addedBy: "editor" };
  const r = mergeIncoming([editor], parse([item()]), TODAY);
  assert.deepEqual(r.items, [editor, { ...item(), addedBy: COS, addedAt: "2026-12-21" }]);
  assert.deepEqual(r.added, ["cos-20261221-jsu-budget"]);
});

test("merge: an item still on the list is updated and keeps its skips and date", () => {
  const prior = { ...item(), addedBy: COS, addedAt: "2026-12-14", skips: 1 };
  const r = mergeIncoming([prior], parse([item({ angle: "New angle" })]), new Date("2026-12-28T00:00:00Z"));
  assert.deepEqual(r.items, [{ ...item({ angle: "New angle" }), addedBy: COS, addedAt: "2026-12-14", skips: 1 }]);
  assert.deepEqual(r.updated, [item().id]);
});

test("merge: a finished or dropped item cannot be revived by a later resend", () => {
  const r = mergeIncoming([], parse([item()]), new Date("2026-12-28T00:00:00Z"));
  assert.deepEqual(r.items, []);
  assert.deepEqual(r.ignored, [item().id]);
});

test("merge: a Chief of Staff item left out of the batch is withdrawn; others are untouched", () => {
  const editor = { id: "e1", topic: "Editor item" };
  const prior = { ...item(), addedBy: COS, addedAt: "2026-12-21" };
  const r = mergeIncoming([editor, prior], [], TODAY);
  assert.deepEqual(r.items, [editor]);
  assert.deepEqual(r.withdrawn, [item().id]);
});

test("merge: an id dated in the future is ignored; a broken current list is refused", () => {
  assert.deepEqual(mergeIncoming([], parse([item({ id: "cos-20261231-x" })]), TODAY).ignored, ["cos-20261231-x"]);
  assert.throws(() => mergeIncoming({}, [], TODAY), /not a JSON array/);
});
