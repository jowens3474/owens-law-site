import { test } from "node:test";
import assert from "node:assert/strict";
import { pickNewestBrief, briefHeadline } from "./newest-brief.ts";

const brief = (slug, date, publishedAt) => ({
  slug,
  date,
  publishedAt,
  tags: ["morning-brief"],
});

test("returns the newest of three briefs", () => {
  const posts = [
    brief("a", "2026-12-10"),
    brief("c", "2026-12-12"),
    brief("b", "2026-12-11"),
  ];
  assert.equal(pickNewestBrief(posts)?.slug, "c");
});

test("a newer non-brief is ignored", () => {
  const posts = [
    { slug: "story", date: "2026-12-14", tags: ["corruption-case"] },
    { slug: "untagged", date: "2026-12-14" },
    brief("a", "2026-12-10"),
  ];
  assert.equal(pickNewestBrief(posts)?.slug, "a");
});

test("same-date tie is broken by publishedAt", () => {
  const posts = [
    brief("early", "2026-12-12", "2026-12-12T11:00:00Z"),
    brief("late", "2026-12-12", "2026-12-12T13:00:00Z"),
  ];
  assert.equal(pickNewestBrief(posts)?.slug, "late");
  assert.equal(pickNewestBrief([...posts].reverse())?.slug, "late");
});

test("empty or brief-less arrays return undefined", () => {
  assert.equal(pickNewestBrief([]), undefined);
  assert.equal(
    pickNewestBrief([{ slug: "s", date: "2026-12-01", tags: ["x"] }]),
    undefined,
  );
});

test("briefHeadline strips prefix and date", () => {
  assert.equal(
    briefHeadline("Morning Brief: Dec 11 · Nissan Puts \$700M in Canton"),
    "Nissan Puts \$700M in Canton",
  );
});

test("briefHeadline strips prefix without date", () => {
  assert.equal(briefHeadline("Morning Brief: Just a headline"), "Just a headline");
});

test("briefHeadline leaves unprefixed titles unchanged", () => {
  assert.equal(briefHeadline("Some Other Title"), "Some Other Title");
});

test("briefHeadline falls back to original when nothing remains", () => {
  assert.equal(briefHeadline("Morning Brief: "), "Morning Brief: ");
});
