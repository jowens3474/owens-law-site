// Central place to rebrand the publication. Change these and the whole site updates.
import missionData from "./mission.json";
import socialData from "./social.json";

if (typeof missionData.statement !== "string" || !missionData.statement.trim()) {
  throw new Error('lib/mission.json must hold a non-empty "statement" string.');
}

if (
  typeof socialData.facebook !== "string" ||
  !/^https:\/\/\S+$/.test(socialData.facebook)
) {
  throw new Error('lib/social.json must hold an https:// URL in "facebook".');
}

export const site = {
  // The name and tagline are also baked into app/opengraph-image.png, its
  // alt text (app/opengraph-image.alt.txt: one line, no trailing newline),
  // and the Facebook images in docs/brand/. Remake those whenever either
  // changes.
  name: "The Jackson Wire",
  shortName: "Jackson Wire",
  owner: "Jackson Wire Partnership",
  url: "https://www.thejacksonwire.com",
  tagline: "Business, economics, and what is coming next in Jackson.",
  description:
    "Independent, research-driven reporting on business, economics, and development in Jackson and Mississippi. We read the filings, budgets, contracts, and agendas so readers see what is coming before it is announced.",
  // The Wire's mission. The text lives in lib/mission.json; see
  // docs/EDITORIAL-DIRECTION.md for everywhere it appears.
  mission: missionData.statement.trim(),
  email: "capitolmain42@gmail.com",
  // The Facebook Page's public URL. It lives in lib/social.json and is used by
  // the footer and the publisher JSON-LD in app/layout.tsx. The daily email
  // gets it from scripts/lib/social.mjs, which reads the JSON itself.
  facebook: socialData.facebook,
  city: "Jackson, Mississippi",
  founded: 2026,
  // Human editor of record. Every article carries this byline and the
  // NewsArticle schema names this Person as editor.
  editor: {
    name: "J. Edward",
    title: "Editor",
    path: "/about/editor",
  },
} as const;

export interface Category {
  name: string;
  slug: string;
  blurb: string;
}

export const categories: Category[] = [
  {
    name: "Business",
    slug: "business",
    blurb:
      "Companies, deals, jobs, and capital moving through metro Jackson, reported from the filings before the press release.",
  },
  {
    name: "Economy",
    slug: "economy",
    blurb:
      "Budgets, taxes, rates, wages, and the numbers that decide what Jackson can afford.",
  },
  {
    name: "Development",
    slug: "development",
    blurb:
      "What is being built, what is proposed, and what is stuck: projects, permits, incentives, and the votes that move them.",
  },
  {
    name: "Real Estate",
    slug: "real-estate",
    blurb: "Home sales, rents, land, and the neighborhoods on the move.",
  },
  {
    name: "Politics",
    slug: "politics",
    blurb: "City Hall, the county, the Capitol, and the money behind the votes.",
  },
  {
    name: "General News",
    slug: "general-news",
    blurb: "Courts, public safety, and the rest of the capital city.",
  },
];

export const categoryBySlug = (slug: string): Category | undefined =>
  categories.find((c) => c.slug === slug);

export const categoryByName = (name: string): Category | undefined =>
  categories.find((c) => c.name === name);
