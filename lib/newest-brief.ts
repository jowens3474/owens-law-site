import type { Post } from "./posts";

// Newest Morning Brief in the list: latest date, with publishedAt breaking a
// same-date tie. Pure and dependency-free so plain Node can load it in tests.
export function pickNewestBrief(posts: Post[]): Post | undefined {
  let best: Post | undefined;
  for (const p of posts) {
    if (!(p.tags ?? []).includes("morning-brief")) continue;
    if (!best || isNewer(p, best)) best = p;
  }
  return best;
}

function isNewer(a: Post, b: Post): boolean {
  if (a.date !== b.date) return a.date > b.date;
  return (a.publishedAt ?? "") > (b.publishedAt ?? "");
}

// Strip the "Morning Brief: " prefix and the leading "Mon D · " date from a
// brief title, leaving just the headline. Falls back to the original title if
// nothing would be left.
export function briefHeadline(title: string): string {
  const stripped = title
    .replace(/^Morning Brief:\s*(?:[A-Z][a-z]{2}\s+\d{1,2}\s*·\s*)?/, "")
    .trim();
  return stripped || title;
}
