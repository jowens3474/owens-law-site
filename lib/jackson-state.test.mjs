// Run with: node --test lib/jackson-state.test.mjs
// Checks which stories /jackson-state picks up and where it files them.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  JSU_SECTIONS,
  groupJsuPosts,
  isJsuPost,
  jsuSectionFor,
} from "./jackson-state.ts";

const post = (slug, title, extra = {}) => ({
  slug,
  title,
  category: "General News",
  ...extra,
});

const JSU = [
  post(
    "jackson-state-tc-taylor-rebuilds-staff",
    "Jackson State Names a Defensive Coordinator as T.C. Taylor Rebuilds a Gutted Staff",
  ),
  post(
    "jackson-state-veterans-memorial-stadium-last-game",
    "Was That Jackson State's Last Game at the Vet?",
    { category: "Development" },
  ),
  post(
    "grand-chateau-apartments-jsu-student-housing",
    "Empty Apartments on Capitol Street: Owner Pitches JSU Housing",
  ),
  post("jsu-president-search", "JSU Trustees Name an Interim President"),
  post("jsu-ihl-budget", "IHL Trims the JSU Budget Request"),
];

const NOT_JSU = [
  post("mississippi-state-bulldogs-opener", "Mississippi State Opens Against Ole Miss"),
  post("jackson-public-schools-board", "Jackson Public Schools Board Votes on Calendar"),
  post("jackson-county-sheriff", "Jackson County Sheriff Names New Deputy"),
  post("ole-miss-district-ihl", "Ole Miss Picks a Developer After IHL Approval"),
  post("msu-kamario-taylor", "Don't Fire Jeff Lebby. Kamario Taylor's Toe Broke the Season."),
  post("ummc-state-street-site", "UMMC Cancer Center Site on State Street"),
  post("jackson-state-street-closure", "Jackson State Street Closed for Repairs"),
  post("state-of-jackson", "The State of Jackson Politics"),
  post("morning-brief-2026-10-22", "Morning Brief: Medical District Study Lands", {
    tags: ["morning-brief"],
  }),
  post("jsusan-not-an-acronym", "Jsusan Smith Opens a Shop"),
];

test("matches stories that name Jackson State, JSU, T.C. Taylor or the Vet", () => {
  for (const p of JSU) assert.equal(isJsuPost(p), true, p.slug);
});

test("matches on the slug alone", () => {
  assert.equal(isJsuPost(post("jackson-state-budget", "A Budget Story")), true);
  assert.equal(isJsuPost(post("tc-taylor-rebuild", "A Coaching Story")), true);
  assert.equal(isJsuPost(post("t-c-taylor-rebuild", "A Coaching Story")), true);
});

test("matches on the search title", () => {
  const p = post("x", "Was That the Last Game at the Vet?", {
    seoTitle: "Veterans Memorial Stadium: Jackson State and who holds leverage",
  });
  assert.equal(isJsuPost(p), true);
});

test("matches a possessive Jackson State title with a neutral slug", () => {
  assert.equal(isJsuPost(post("budget-story", "Jackson State's Budget Gets a Look")), true);
});

test("JSU or the stadium name alone is not enough", () => {
  assert.equal(isJsuPost(post("falls-to-ole-miss", "JSU falls to Ole Miss")), false);
  assert.equal(
    isJsuPost(post("stadium-columbus", "Veterans Memorial Stadium in Columbus")),
    false,
  );
});

test("JSU with Tigers or SWAC context matches", () => {
  assert.equal(isJsuPost(post("opener-recap", "JSU Tigers win SWAC opener")), true);
});

test("does not match unrelated stories", () => {
  for (const p of NOT_JSU) assert.equal(isJsuPost(p), false, p.slug);
});

test("a body-only mention does not count", () => {
  const p = { ...post("a-story", "A Story"), body: ["Jackson State is mentioned here."] };
  assert.equal(isJsuPost(p), false);
});

test("files each matched story under one topic section", () => {
  assert.equal(jsuSectionFor(JSU[0]), "athletics");
  assert.equal(jsuSectionFor(JSU[1]), "campus");
  assert.equal(jsuSectionFor(JSU[2]), "campus");
  assert.equal(jsuSectionFor(JSU[3]), "leadership");
  assert.equal(jsuSectionFor(JSU[4]), "leadership");
});

test("an unmatched story has no section; a matched one with no topic has none", () => {
  assert.equal(jsuSectionFor(NOT_JSU[0]), null);
  assert.equal(jsuSectionFor(post("jsu-misc", "JSU Notes")), null);
});

test("groups keep order, repeat each story in latest plus one section", () => {
  const g = groupJsuPosts([...NOT_JSU, ...JSU]);
  assert.deepEqual(
    g.latest.map((p) => p.slug),
    JSU.map((p) => p.slug),
  );
  assert.deepEqual(g.athletics.map((p) => p.slug), [JSU[0].slug]);
  assert.deepEqual(g.campus.map((p) => p.slug), [JSU[1].slug, JSU[2].slug]);
  assert.deepEqual(g.leadership.map((p) => p.slug), [JSU[3].slug, JSU[4].slug]);
  const sectioned = [...g.athletics, ...g.campus, ...g.leadership];
  assert.equal(new Set(sectioned).size, sectioned.length);
});

test("an empty list gives empty groups", () => {
  const g = groupJsuPosts([]);
  assert.deepEqual(g, { latest: [], athletics: [], leadership: [], campus: [] });
});

test("section ids match the groups the page reads", () => {
  assert.deepEqual(
    JSU_SECTIONS.map((s) => s.id),
    ["athletics", "leadership", "campus"],
  );
});
