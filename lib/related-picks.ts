// Growth experiment: "Read next" picks. Pure and self-contained so the whole
// experiment can be removed by deleting this file and its call sites, or
// switched off by setting READ_NEXT_ENABLED to false. See the call sites in
// app/article/[slug]/page.tsx.

export const READ_NEXT_ENABLED = true;
// Limits used at the call sites.
export const READ_NEXT_PICKS = 4;
export const KEEP_READING_MAX = 3;
export const BRIEF_STORIES_MAX = 5;

export type PickPost = {
  slug: string;
  title: string;
  date: string; // YYYY-MM-DD
  category: string;
  tags?: string[];
};

const BRIEF_TAG = "morning-brief";
const IGNORED_TAGS = new Set([BRIEF_TAG, "explainer"]);
const DAY_MS = 86_400_000;

function isBriefPost(p: PickPost): boolean {
  return p.tags?.includes(BRIEF_TAG) ?? false;
}

function dayNumber(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / DAY_MS);
}

// Newest first, then slug, so equal dates order the same way on every build.
function byDateThenSlug(a: PickPost, b: PickPost): number {
  if (a.date !== b.date) return a.date < b.date ? 1 : -1;
  return a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0;
}

// Full stories only: no briefs, nothing dated after today.
function eligible<T extends PickPost>(all: T[], today: string): T[] {
  return all.filter((p) => !isBriefPost(p) && p.date <= today);
}

function score(post: PickPost, p: PickPost): number {
  let s = 0;
  const mine = new Set(post.tags ?? []);
  for (const t of p.tags ?? []) {
    if (mine.has(t) && !IGNORED_TAGS.has(t)) s += 3;
  }
  if (p.category === post.category) s += 1;
  const gap = Math.abs(dayNumber(p.date) - dayNumber(post.date));
  if (gap <= 14) s += 2;
  else if (gap <= 60) s += 1;
  return s;
}

export function pickRelated<T extends PickPost>(
  post: PickPost,
  all: T[],
  limit: number,
  today: string,
): T[] {
  const pool = eligible(all, today).filter((p) => p.slug !== post.slug);
  const scored = pool
    .map((p) => ({ p, s: score(post, p) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || byDateThenSlug(a.p, b.p))
    .map((x) => x.p)
    .slice(0, limit);
  if (scored.length >= limit) return scored;
  const have = new Set(scored.map((p) => p.slug));
  const fill = [...pool]
    .sort(byDateThenSlug)
    .filter((p) => !have.has(p.slug))
    .slice(0, limit - scored.length);
  return [...scored, ...fill];
}

export function pickBriefStories<T extends PickPost>(
  brief: PickPost,
  all: T[],
  limit: number,
  today: string,
): T[] {
  const pool = eligible(all, today);
  const newest = brief.date ? dayNumber(brief.date) : 0;
  const recent = pool
    .map((p, i) => ({ p, i }))
    .filter(({ p }) => {
      const age = newest - dayNumber(p.date);
      return age >= 0 && age <= 2;
    })
    .sort((a, b) => (a.p.date === b.p.date ? a.i - b.i : a.p.date < b.p.date ? 1 : -1))
    .map((x) => x.p);
  if (recent.length >= 3) return recent.slice(0, limit);
  // Quiet stretch: show the newest full stories instead.
  return pool
    .map((p, i) => ({ p, i }))
    .sort((a, b) => (a.p.date === b.p.date ? a.i - b.i : a.p.date < b.p.date ? 1 : -1))
    .map((x) => x.p)
    .slice(0, limit);
}

// Picks whose slugs are not in `exclude`, at most `limit`.
export function withoutSlugs<T extends PickPost>(
  picks: T[],
  exclude: PickPost[],
  limit: number,
): T[] {
  const skip = new Set(exclude.map((p) => p.slug));
  return picks.filter((p) => !skip.has(p.slug)).slice(0, limit);
}
