import { test } from "node:test";
import assert from "node:assert/strict";
import {
  selectRelated,
  selectRelatedForTopic,
  RELATED_KEYWORDS,
} from "./related.ts";

const post = (slug, date, over = {}) => ({
  slug,
  title: `Story ${slug.length}`,
  dek: "A dek.",
  category: "News",
  author: "Staff",
  date,
  views: 0,
  body: ["Nothing relevant here."],
  ...over,
});

const FIXTURE = [
  post("a-landfill", "2026-12-01", { title: "Landfill contract renewed" }),
  post("b-garbage", "2026-12-05", { dek: "Garbage pickup slips again." }),
  post("c-unrelated", "2026-12-06"),
  post("d-richards", "2026-11-20", { body: ["Richard’s Disposal missed routes."] }),
  post("e-water", "2026-12-03", { tags: ["boil-notice"], body: ["JXN Water crews."] }),
  post("f-waterfall", "2026-12-04", { title: "A waterfall hike" }),
  post("g-kiosk", "2026-12-05", { title: "Library budget sets aside $60K for a water kiosk" }),
  post("g-shooting", "2026-12-02", { category: "Crime", title: "Shooting on Terry Road" }),
  post("h-jps", "2026-12-07", { title: "JPS names a superintendent" }),
];

test("matches are newest first", () => {
  const out = selectRelatedForTopic(FIXTURE, "trash");
  assert.deepEqual(out.map((p) => p.slug), ["b-garbage", "a-landfill"]);
});

test("limits to four by default and honors a custom limit", () => {
  const many = Array.from({ length: 9 }, (_, i) =>
    post(`g${i}`, `2026-12-0${i + 1}`, { title: "Garbage news" }),
  );
  assert.equal(selectRelatedForTopic(many, "trash").length, 4);
  assert.equal(selectRelatedForTopic(many, "trash", 2).length, 2);
  assert.equal(selectRelatedForTopic(many, "trash", 0).length, 0);
});

test("duplicate slugs appear once", () => {
  const dup = [FIXTURE[0], FIXTURE[0], FIXTURE[1]];
  const out = selectRelatedForTopic(dup, "trash");
  assert.deepEqual(out.map((p) => p.slug), ["b-garbage", "a-landfill"]);
});

test("matches whole words only, case-insensitively", () => {
  const out = selectRelatedForTopic(FIXTURE, "boilWater");
  assert.deepEqual(out.map((p) => p.slug), ["e-water"]);
  assert.equal(selectRelated([post("x", "2026-01-01", { title: "JPS board" })], ["jps"]).length, 1);
  assert.equal(selectRelated([post("x", "2026-01-01", { title: "Jpsilon" })], ["jps"]).length, 0);
});

test("category and tags are searched", () => {
  const out = selectRelatedForTopic(FIXTURE, "homicides");
  assert.deepEqual(out.map((p) => p.slug), ["g-shooting"]);
});

test("empty input or no matches gives an empty list", () => {
  assert.deepEqual(selectRelatedForTopic([], "schools"), []);
  assert.deepEqual(selectRelatedForTopic([FIXTURE[2]], "schools"), []);
  assert.deepEqual(selectRelated(FIXTURE, []), []);
});

test("does not mutate its input", () => {
  const copy = FIXTURE.map((p) => p.slug);
  selectRelatedForTopic(FIXTURE, "trash");
  assert.deepEqual(FIXTURE.map((p) => p.slug), copy);
});

test("every topic has keywords", () => {
  for (const k of Object.values(RELATED_KEYWORDS)) assert.ok(k.length > 0);
});

test("a story whose only match is in its body is not selected", () => {
  const bodyOnly = post("body-only", "2026-12-08", {
    body: ["The budget also mentions garbage, JXN Water and police in passing."],
  });
  for (const topic of ["trash", "schools", "boilWater", "homicides"]) {
    assert.deepEqual(selectRelatedForTopic([bodyOnly], topic), [], topic);
  }
  assert.deepEqual(selectRelatedForTopic([FIXTURE[3]], "trash"), []);
});
