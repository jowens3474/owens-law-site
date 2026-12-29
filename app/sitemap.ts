import type { MetadataRoute } from "next";
import { MEETINGS } from "@/lib/meetings";
import { getAllPosts, isBrief, modifiedDateTime } from "@/lib/posts";
import { getAllLaws } from "@/lib/laws";
import { NIL_GUIDE } from "@/lib/nil";
import { SPORTS_SECTIONS } from "@/lib/sports";
import { FOOD_UPDATED, getLists } from "@/lib/food";
import { SENATE_RACE } from "@/lib/senate-race";
import { getAllRulings } from "@/lib/rulings";
import { categories } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { GUIDES } from "@/lib/guides";
import { lastModified } from "@/lib/last-modified";
import { JSU_PATH } from "@/lib/jackson-state";

// Refresh at most daily; deploys rebuild it sooner. Each refresh is a billed
// cache write on Vercel.
export const revalidate = 86400;

export default function sitemap(): MetadataRoute.Sitemap {
  const posts = getAllPosts();
  const latest = posts[0] ? new Date(posts[0].date) : new Date();
  const rulings = getAllRulings();
  const guideDates = GUIDES.flatMap((g) =>
    g.checked ? [lastModified({ checked: g.checked, updated: g.updated })] : [],
  ).sort();
  const latestGuideChange = guideDates.length
    ? new Date(guideDates[guideDates.length - 1])
    : latest;

  const staticPages: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), lastModified: latest, changeFrequency: "daily", priority: 1 },
    {
      url: absoluteUrl("/about"),
      lastModified: latest,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/corruption-case"),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/economy/sales-tax"),
      lastModified: latest,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/newsletter"),
      lastModified: latest,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/pro"),
      lastModified: latest,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/pipeline"),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/meetings"),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...MEETINGS.map((m) => ({
      url: absoluteUrl(`/meetings/${m.id}`),
      lastModified: m.fetched ? new Date(m.fetched) : latest,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
    {
      url: absoluteUrl("/guides"),
      lastModified: latestGuideChange,
      changeFrequency: "weekly",
      priority: 0.6,
    },
    ...GUIDES.map((g) => ({
      url: absoluteUrl(g.href),
      // A guide with no checked date reads its source itself (see lib/guides.ts).
      lastModified: g.checked
        ? new Date(lastModified({ checked: g.checked, updated: g.updated }))
        : new Date(),
      changeFrequency: g.changeFrequency,
      priority: g.priority,
    })),
    {
      url: absoluteUrl("/data-centers"),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: absoluteUrl(JSU_PATH),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: absoluteUrl(`/${SENATE_RACE.slug}`),
      lastModified: new Date(SENATE_RACE.lastUpdated),
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: absoluteUrl("/sports"),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...SPORTS_SECTIONS.map((s) => ({
      url: absoluteUrl(`/sports/${s.slug}`),
      lastModified: latest,
      changeFrequency: "daily" as const,
      priority: 0.7,
    })),
    {
      url: absoluteUrl("/food"),
      lastModified: new Date(FOOD_UPDATED),
      changeFrequency: "weekly",
      priority: 0.6,
    },
    ...getLists().map((l) => ({
      url: absoluteUrl(`/food/${l.slug}`),
      lastModified: new Date(FOOD_UPDATED),
      changeFrequency: "weekly" as const,
      priority: 0.6,
    })),
    // The NIL guide stays out of the sitemap until it has content.
    ...(NIL_GUIDE.sections.length > 0
      ? [
          {
            url: absoluteUrl("/sports/nil/guide"),
            lastModified: latest,
            changeFrequency: "monthly" as const,
            priority: 0.7,
          },
        ]
      : []),
    {
      url: absoluteUrl("/laws"),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.8,
    },
    ...getAllLaws().map((l) => ({
      url: absoluteUrl(`/laws/${l.slug}`),
      lastModified: new Date(l.updated ?? l.date),
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    // The rulings hub and entries stay out of the sitemap until one is published.
    ...(rulings.length > 0
      ? [
          {
            url: absoluteUrl("/rulings"),
            lastModified: latest,
            changeFrequency: "daily" as const,
            priority: 0.8,
          },
          ...rulings.map((r) => ({
            url: absoluteUrl(`/rulings/${r.slug}`),
            lastModified: new Date(r.updated ?? r.date),
            changeFrequency: "monthly" as const,
            priority: 0.7,
          })),
        ]
      : []),
    {
      url: absoluteUrl("/explainers"),
      lastModified: latest,
      changeFrequency: "weekly",
      priority: 0.7,
    },
    {
      url: absoluteUrl("/archive"),
      lastModified: latest,
      changeFrequency: "daily",
      priority: 0.4,
    },
    {
      url: absoluteUrl("/methodology"),
      lastModified: latest,
      changeFrequency: "monthly",
      priority: 0.6,
    },
    {
      url: absoluteUrl("/corrections"),
      lastModified: latest,
      changeFrequency: "weekly",
      priority: 0.5,
    },
    {
      url: absoluteUrl("/privacy"),
      lastModified: latest,
      changeFrequency: "yearly",
      priority: 0.2,
    },
  ];

  const categoryPages: MetadataRoute.Sitemap = categories.map((c) => ({
    url: absoluteUrl(`/category/${c.slug}`),
    lastModified: latest,
    changeFrequency: "daily",
    priority: 0.6,
  }));

  // Morning Briefs digest other outlets' reporting; keep them out of the index.
  const indexable = posts.filter((p) => !isBrief(p));
  const articlePages: MetadataRoute.Sitemap = indexable.map((p) => ({
    url: absoluteUrl(`/article/${p.slug}`),
    lastModified: modifiedDateTime(p),
    changeFrequency: "monthly",
    priority: 0.8,
    images: p.image ? [absoluteUrl(p.image)] : undefined,
  }));

  return [...staticPages, ...categoryPages, ...articlePages];
}
