// Sorts the Wire's stories into the sections of /jackson-state. Pure and
// dependency-free so node --test can run it (see lib/jackson-state.test.mjs).
//
// A story counts as Jackson State coverage when its title, search title or
// slug names the university, its football coach or its home stadium. Only
// those fields are read: a body or dek that mentions Jackson State in passing
// does not make the story a JSU story. The bare words "Jackson" and "State"
// never match on their own, so Mississippi State, Jackson Public Schools and
// Jackson County stay out. "IHL" is not an identity term, because the board
// also governs Ole Miss and Mississippi State; it only places a story that
// already matched into the leadership section.

export interface JsuPostLike {
  slug: string;
  title: string;
  seoTitle?: string;
  category?: string;
  categories?: string[];
  tags?: string[];
}

export type JsuSectionId = "athletics" | "leadership" | "campus";

export interface JsuSection {
  id: JsuSectionId;
  heading: string;
  blurb: string;
}

export const JSU_PATH = "/jackson-state";

// In the order the page shows them.
export const JSU_SECTIONS: JsuSection[] = [
  {
    id: "athletics",
    heading: "Athletics",
    blurb: "Football, the coaching staff and the Tigers' seasons.",
  },
  {
    id: "leadership",
    heading: "Leadership and governance",
    blurb: "The president's office, the IHL board of trustees and the budget.",
  },
  {
    id: "campus",
    heading: "Campus and stadium",
    blurb: "The campus, student housing and the stadium the Tigers play in.",
  },
];

// Who the story is about. Text is lowercased with hyphens and punctuation
// folded to single spaces first, so slugs and titles read the same way.
// Apostrophes are stripped, so "Jackson State's" reads "jackson states".
const STRONG: RegExp[] = [/\bjackson states?(?! street)\b/, /\bt ?c taylor\b/];

// "JSU" also means Jacksonville State, and other towns have a Veterans
// Memorial Stadium, so these count only with Jackson State context in the
// same fields: Jackson, Tigers, SWAC, IHL, T.C. Taylor, or a slug that
// itself says jackson-state or jsu.
const WEAK: RegExp[] = [/\bjsu\b/, /\bveterans memorial stadium\b/];
const WEAK_CONTEXT = /\b(jackson|tigers|swac|ihl|t ?c taylor)\b/;
const WEAK_SLUG_CONTEXT = /\b(jackson states?|jsu)\b/;

// Which section it belongs in. Checked in this order, first hit wins, so a
// story about the stadium that also says "Tigers" files under campus.
const SECTION_TERMS: [JsuSectionId, RegExp][] = [
  [
    "campus",
    /\b(stadium|the vet|campus|housing|dorms?|ummc|medical district|construction|building)\b/,
  ],
  [
    "leadership",
    /\b(president|interim|chancellor|ihl|institutions of higher learning|trustees?|board|budget|funding|appropriations?|legislature|lawmakers|regents|accreditation)\b/,
  ],
  [
    "athletics",
    /\b(football|coach|coaches|coaching|coordinator|assistants?|staff|tigers|swac|season|game|recruit\w*|quarterback|athletics?|athletic director|band|basketball|baseball)\b/,
  ],
];

function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function haystack(p: JsuPostLike): string {
  return normalize(
    [
      p.title,
      p.seoTitle ?? "",
      p.slug,
      p.category ?? "",
      ...(p.categories ?? []),
      ...(p.tags ?? []),
    ].join(" | "),
  );
}

export function isJsuPost(p: JsuPostLike): boolean {
  const text = haystack(p);
  if (STRONG.some((re) => re.test(text))) return true;
  if (!WEAK.some((re) => re.test(text))) return false;
  return WEAK_CONTEXT.test(text) || WEAK_SLUG_CONTEXT.test(normalize(p.slug));
}

// The one topic section a story files under, or null when it belongs only in
// the latest list.
export function jsuSectionFor(p: JsuPostLike): JsuSectionId | null {
  if (!isJsuPost(p)) return null;
  const text = haystack(p);
  for (const [id, re] of SECTION_TERMS) {
    if (re.test(text)) return id;
  }
  return null;
}

export interface JsuGroups<T> {
  latest: T[];
  athletics: T[];
  leadership: T[];
  campus: T[];
}

// Keeps the incoming order (the site's posts arrive newest first).
export function groupJsuPosts<T extends JsuPostLike>(posts: T[]): JsuGroups<T> {
  const groups: JsuGroups<T> = {
    latest: [],
    athletics: [],
    leadership: [],
    campus: [],
  };
  for (const p of posts) {
    if (!isJsuPost(p)) continue;
    groups.latest.push(p);
    const id = jsuSectionFor(p);
    if (id) groups[id].push(p);
  }
  return groups;
}
