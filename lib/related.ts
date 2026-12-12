import type { Post } from "./posts";

// Related-coverage picker for the service pages. Pure: give it a list of
// posts and a topic, and it returns up to `limit` matching stories, newest
// first, with no repeats. Matching is plain keyword search over a story's
// headline, dek, category and tags. Body text is not searched: a passing mention deep in a story is not coverage of the topic.

export type RelatedTopic = "trash" | "schools" | "boilWater" | "homicides";

export const RELATED_KEYWORDS: Record<RelatedTopic, string[]> = {
  trash: ["solid waste", "landfill", "garbage", "Richard"],
  schools: ["Jackson Public Schools", "JPS", "school board", "superintendent"],
  // Not bare "water": it matched water kiosks and water permits, which are not water-service news.
  boilWater: ["JXN Water", "boil", "boil-water", "water main", "water outage", "water pressure"],
  homicides: ["homicide", "shooting", "crime", "police", "JPD"],
};

export const RELATED_LIMIT = 4;

function escape(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Whole-word match that also accepts a plural or possessive ending.
function matcher(keywords: string[]): RegExp {
  const parts = keywords.map((k) => escape(k.trim())).filter(Boolean);
  return new RegExp(`\\b(?:${parts.join("|")})(?:['’]?s)?\\b`, "i");
}

function haystack(p: Post): string {
  return [
    p.title,
    p.dek,
    p.category,
    ...(p.categories ?? []),
    ...(p.tags ?? []),
  ].join("\n");
}

export function selectRelated(
  posts: Post[],
  keywords: string[],
  limit: number = RELATED_LIMIT,
): Post[] {
  const parts = keywords.filter((k) => k.trim());
  if (limit <= 0 || parts.length === 0) return [];
  const re = matcher(parts);
  const seen = new Set<string>();
  const hits: Post[] = [];
  for (const p of posts) {
    if (seen.has(p.slug)) continue;
    seen.add(p.slug);
    if (re.test(haystack(p))) hits.push(p);
  }
  // Newest first; ties keep the input order.
  return hits
    .map((p, i) => ({ p, i }))
    .sort((a, b) =>
      a.p.date < b.p.date ? 1 : a.p.date > b.p.date ? -1 : a.i - b.i,
    )
    .map((x) => x.p)
    .slice(0, limit);
}

export function selectRelatedForTopic(
  posts: Post[],
  topic: RelatedTopic,
  limit: number = RELATED_LIMIT,
): Post[] {
  return selectRelated(posts, RELATED_KEYWORDS[topic], limit);
}
