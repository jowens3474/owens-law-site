import assert from "node:assert";
import {
  pickRelated,
  pickBriefStories,
  withoutSlugs,
  READ_NEXT_ENABLED,
} from "./related-picks.ts";

const TODAY = "2026-12-10";
const mk = (slug, date, category = "Sports", tags = []) => ({
  slug,
  title: slug,
  date,
  category,
  tags,
});
const slugs = (xs) => xs.map((p) => p.slug);

// the experiment flag ships on
{
  assert.strictEqual(READ_NEXT_ENABLED, true);
}

// briefs and the post itself are never returned
{
  const post = mk("me", "2026-12-08", "General News", ["pipeline"]);
  const all = [
    post,
    mk("brief", "2026-12-09", "General News", ["morning-brief", "pipeline"]),
    mk("a", "2026-12-07", "General News", ["pipeline"]),
    mk("b", "2026-12-06", "General News"),
    mk("c", "2026-12-05", "General News"),
  ];
  const out = pickRelated(post, all, 4, TODAY);
  assert.deepStrictEqual(slugs(out).sort(), ["a", "b", "c"]);
}

// a shared tag beats a shared category
{
  const post = mk("me", "2026-12-08", "Sports", ["sports-sec"]);
  const all = [
    mk("cat", "2026-12-09", "Sports", []),
    mk("tag", "2026-12-01", "Other", ["sports-sec"]),
  ];
  assert.strictEqual(pickRelated(post, all, 1, TODAY)[0].slug, "tag");
}

// future-dated posts are excluded
{
  const post = mk("me", "2026-12-08");
  const all = [mk("future", "2026-12-20"), mk("ok", "2026-12-07")];
  assert.deepStrictEqual(slugs(pickRelated(post, all, 3, TODAY)), ["ok"]);
}

// ties break by date, then slug, whatever the input order
{
  const post = mk("me", "2026-12-08", "X");
  const all = [mk("b", "2026-12-07", "X"), mk("a", "2026-12-07", "X"), mk("c", "2026-12-06", "X")];
  const want = ["a", "b", "c"];
  assert.deepStrictEqual(slugs(pickRelated(post, all, 3, TODAY)), want);
  assert.deepStrictEqual(slugs(pickRelated(post, [...all].reverse(), 3, TODAY)), want);
}

// with no overlap it fills from the newest full stories
{
  const post = mk("me", "2025-01-01", "Old", ["zzz"]);
  const all = [
    mk("n1", "2026-12-09", "Other"),
    mk("n2", "2026-12-08", "Other"),
    mk("n3", "2026-12-07", "Other"),
    mk("brief", "2026-12-09", "Other", ["morning-brief"]),
  ];
  assert.deepStrictEqual(slugs(pickRelated(post, all, 3, TODAY)), ["n1", "n2", "n3"]);
}

// brief stories: same day to two days before, newest first, array order on ties
{
  const brief = mk("brief", "2026-12-08", "General News", ["morning-brief"]);
  const all = [
    mk("old", "2026-12-04"),
    mk("s1", "2026-12-07"),
    mk("s2", "2026-12-08"),
    mk("s3", "2026-12-08"),
    mk("s4", "2026-12-06"),
    mk("tomorrow", "2026-12-09"),
    mk("b2", "2026-12-08", "General News", ["morning-brief"]),
  ];
  assert.deepStrictEqual(slugs(pickBriefStories(brief, all, 5, TODAY)), ["s2", "s3", "s1", "s4"]);
}

// brief stories fall back to the newest full stories when fewer than 3 match
{
  const brief = mk("brief", "2026-12-08", "General News", ["morning-brief"]);
  const all = [
    mk("s1", "2026-12-08"),
    mk("o1", "2026-12-03"),
    mk("o2", "2026-12-02"),
    mk("o3", "2026-12-01"),
  ];
  assert.deepStrictEqual(slugs(pickBriefStories(brief, all, 3, TODAY)), ["s1", "o1", "o2"]);
}

// withoutSlugs drops excluded slugs, keeps order, caps at the limit, and can be empty
{
  const picks = [mk("a", "2026-12-07"), mk("b", "2026-12-06"), mk("c", "2026-12-05"), mk("d", "2026-12-04")];
  assert.deepStrictEqual(slugs(withoutSlugs(picks, [mk("b", "2026-12-06")], 3)), ["a", "c", "d"]);
  assert.deepStrictEqual(slugs(withoutSlugs(picks, [mk("a", "2026-12-07")], 2)), ["b", "c"]);
  assert.deepStrictEqual(withoutSlugs(picks, picks, 3), []);
}
