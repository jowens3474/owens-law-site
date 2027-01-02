import { preloadArticleFont } from "@/app/components/preloadArticleFont";
import { Fragment } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getAllPosts,
  getPostBySlug,
  getRelatedPosts,
  formatDate,
  readingTime,
  isBrief,
  isScheduledSlug,
  modifiedDateTime,
  publishedDateTime,
  todayLocalIso,
} from "@/lib/posts";
import { linkify } from "@/lib/linkify";
import {
  BRIEF_STORIES_MAX,
  KEEP_READING_MAX,
  READ_NEXT_ENABLED,
  READ_NEXT_PICKS,
  pickBriefStories,
  withoutSlugs,
  pickRelated,
} from "@/lib/related-picks";
import TrackedLink from "@/app/components/TrackedLink";
import { capNotFoundLife } from "@/lib/not-found-cap";
import { site, categoryByName } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { SPORTS_SECTIONS } from "@/lib/sports";
import { SENATE_RACE, SENATE_TAG } from "@/lib/senate-race";
import { JSU_PATH, isJsuPost } from "@/lib/jackson-state";
import { JSU_FOOTBALL_PATH, isJsuFootballPost } from "@/lib/jackson-state-football";
import ArticleImage from "@/app/components/ArticleImage";
import Timeline from "@/app/components/Timeline";
import CategoryTag from "@/app/components/CategoryTag";
import ArticleCard from "@/app/components/ArticleCard";
import NewsletterSignup from "@/app/components/NewsletterSignup";
import ShareBar from "@/app/components/ShareBar";
import SummaryBox from "@/app/components/SummaryBox";
import { buildSources } from "@/lib/sources";
import { SUMMARIES, checkSummaries, summaryFor } from "@/lib/summaries";
import { extractCitations } from "@/lib/citations";
import { midSignupAfter } from "@/lib/mid-signup";
import SocialSignupBar from "@/app/components/SocialSignupBar";
import {
  BRIEF_SIGNUP_ENABLED,
  SOCIAL_BAR_ENABLED,
  briefSignupAfter,
} from "@/lib/signup-experiment";

// Rebuilt on every deploy and otherwise served from cache. Each refresh is a
// billed cache write on Vercel, and the daily automated commits redeploy the
// site anyway. A future-dated entry renders on its first visit after its date;
// if its URL is opened early, the not-found render is cached for at most an
// hour (lib/not-found-cap.ts).
export const revalidate = false;

export function generateStaticParams() {
  checkSummaries(SUMMARIES, (s) => Boolean(getPostBySlug(s)) || isScheduledSlug(s));
  return getAllPosts().map((post) => ({ slug: post.slug }));
}

const EXTERNAL_REL = "noopener noreferrer nofollow";
const LINK_CLASS =
  "underline text-crimson hover:text-crimson-bright break-words";

function Linked({ text }: { text: string }) {
  return (
    <>
      {linkify(text).map((seg, i) => (
        <Fragment key={i}>
          {seg.href ? (
            <a
              href={seg.href}
              target="_blank"
              rel={EXTERNAL_REL}
              className={LINK_CLASS}
            >
              {seg.text}
            </a>
          ) : (
            seg.text
          )}
        </Fragment>
      ))}
    </>
  );
}

export async function generateMetadata({
  params,
}: PageProps<"/article/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) return {};
  const url = absoluteUrl(`/article/${slug}`);
  // Exactly one share image. Link-preview clients (Apple Messages in
  // particular) collage every og:image they find, so listing the wide and
  // square cards together produced a stitched two-image thumbnail. Articles
  // with a photo share the photo; the rest share the 1200x630 Open Graph card.
  const images = post.image
    ? [{ url: absoluteUrl(post.image), alt: post.imageAlt ?? post.title }]
    : [
        {
          url: absoluteUrl(`/api/card/${post.slug}?size=og`),
          width: 1200,
          height: 630,
          type: "image/jpeg",
          alt: post.title,
        },
      ];
  return {
    // The short search title when the story has one; the root layout's title
    // template turns it into "<seoTitle> | The Jackson Wire". The social
    // titles below and the JSON-LD headline keep the full headline.
    title: post.seoTitle || post.title,
    description: post.dek,
    authors: [{ name: post.author }],
    alternates: {
      canonical: `/article/${slug}`,
      types: { "text/markdown": `/article/${slug}.md` },
    },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.dek,
      url,
      siteName: site.name,
      publishedTime: publishedDateTime(post),
      modifiedTime: modifiedDateTime(post),
      section: post.category,
      authors: [post.author],
      images,
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description: post.dek,
      images,
    },
    // Morning Briefs stay on the site but out of search results.
    ...(isBrief(post) ? { robots: { index: false, follow: true } } : {}),
  };
}

export default async function ArticlePage({
  params,
}: PageProps<"/article/[slug]">) {
  preloadArticleFont();
  const { slug } = await params;
  const post = getPostBySlug(slug);
  if (!post) {
    if (isScheduledSlug(slug)) await capNotFoundLife();
    notFound();
  }

  const related = getRelatedPosts(post, 3);
  // Read-next experiment (lib/related-picks.ts); null renders production as is.
  const today = todayLocalIso();
  const allPosts = getAllPosts();
  const isMorningBrief = post.tags?.includes("morning-brief") ?? false;
  const picks = READ_NEXT_ENABLED
    ? pickRelated(
        post,
        allPosts,
        isMorningBrief ? BRIEF_STORIES_MAX + KEEP_READING_MAX : READ_NEXT_PICKS,
        today,
      )
    : null;
  // Briefs list their latest full stories separately; Keep Reading skips those.
  const briefStories =
    READ_NEXT_ENABLED && isMorningBrief
      ? pickBriefStories(post, allPosts, BRIEF_STORIES_MAX, today)
      : [];
  // Briefs show no Read-next card, so their list starts at the first pick.
  const keepReading = picks
    ? isMorningBrief
      ? withoutSlugs(picks, briefStories, KEEP_READING_MAX)
      : picks.slice(1, 1 + KEEP_READING_MAX)
    : related;
  // Where the compact newsletter box goes in this story, if anywhere.
  const signupAfter = midSignupAfter(post.body);

  const categorySlug = categoryByName(post.category)?.slug;
  const breadcrumbsJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteUrl("/") },
      ...(categorySlug
        ? [
            {
              "@type": "ListItem",
              position: 2,
              name: post.category,
              item: absoluteUrl(`/category/${categorySlug}`),
            },
          ]
        : []),
      {
        "@type": "ListItem",
        position: categorySlug ? 3 : 2,
        name: post.title,
        item: absoluteUrl(`/article/${post.slug}`),
      },
    ],
  };

  const brief = isBrief(post);
  const typeLabel = brief
    ? "Morning Brief"
    : post.tags?.includes("analysis")
      ? "Analysis"
      : post.tags?.includes("explainer")
        ? "Explainer"
        : "News";
  const summary = brief ? null : summaryFor(post.slug);
  const sources = buildSources(
    post.body.flatMap((para) => linkify(para).flatMap((s) => (s.href ? [s.href] : []))),
    extractCitations(post),
    new URL(absoluteUrl("/")).hostname,
  );
  // Wide 16:9 first (Google wants >=1200px wide), then square; a real photo
  // replaces both.
  const articleImages = post.image
    ? [absoluteUrl(post.image)]
    : [
        absoluteUrl(`/api/card/${post.slug}?size=wide`),
        absoluteUrl(`/api/card/${post.slug}`),
      ];
  const editorId = absoluteUrl(`${site.editor.path}#person`);
  const articleJsonLd = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    headline: post.title,
    description: post.dek,
    datePublished: publishedDateTime(post),
    dateModified: modifiedDateTime(post),
    articleSection: brief ? "Briefing" : post.category,
    inLanguage: "en-US",
    isAccessibleForFree: true,
    // The staff byline is the newsroom; a named byline is a person.
    author: [
      post.author === "Jackson Wire Staff"
        ? { "@type": "Organization", name: post.author, url: absoluteUrl("/about") }
        : { "@type": "Person", name: post.author },
    ],
    editor: {
      "@type": "Person",
      "@id": editorId,
      name: site.editor.name,
      jobTitle: site.editor.title,
      url: absoluteUrl(site.editor.path),
    },
    publisher: { "@id": absoluteUrl("/#org") },
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": absoluteUrl(`/article/${post.slug}`),
    },
    image: articleImages,
    thumbnailUrl: articleImages[0],
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbsJsonLd) }}
      />
      <nav className="mb-6 font-sans text-xs uppercase tracking-widest text-muted">
        <Link href="/" className="hover:text-crimson">
          Home
        </Link>
        <span className="px-2">/</span>
        <CategoryTag category={post.category} className="align-baseline" />
      </nav>

      <article id="story">
        <header>
          <p className="mb-2 font-sans text-xs font-bold uppercase tracking-widest text-crimson">{typeLabel}</p>
          <h1 className="text-balance font-serif text-3xl font-bold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-[3.25rem]">
            {post.title}
          </h1>
          <p className="mt-4 font-sans text-lg leading-relaxed text-muted sm:text-[19px]">
            {post.dek}
          </p>
          <div className="mt-5 flex flex-col gap-y-1 border-y border-rule py-4 font-sans text-[13px] sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
            <div className="flex flex-wrap items-center gap-x-2">
              <span className="font-bold">By {post.author}</span>
              <span className="text-muted">·</span>
              <span className="text-muted">
                Edited by{" "}
                <Link
                  href={site.editor.path}
                  rel="author"
                  className="font-semibold text-ink hover:text-crimson"
                >
                  {site.editor.name}
                </Link>
              </span>
            </div>
            <span className="hidden text-muted sm:inline">·</span>
            <div className="flex flex-wrap items-center gap-x-2">
              <time dateTime={publishedDateTime(post)} className="text-muted">
                {formatDate(post.date)}
              </time>
              {post.updated && post.updated !== post.date && (
                <>
                  <span className="text-muted">·</span>
                  <span className="text-muted">
                    Updated{" "}
                    <time dateTime={post.updated}>{formatDate(post.updated)}</time>
                  </span>
                </>
              )}
              <span className="text-muted">·</span>
              <span className="text-muted">{readingTime(post)} min read</span>
            </div>
          </div>
        </header>

        {post.image && (
          <ArticleImage
            post={post}
            preload
            sizes="(max-width: 768px) 100vw, 768px"
            className="mt-6 aspect-[16/9] w-full"
          />
        )}

        {summary && <SummaryBox summary={summary} checkedLabel={formatDate(summary.checked)} />}

        {post.tags?.includes("morning-brief") ? (
          <ol className="mt-10 space-y-10">
            {post.body.map((para, i) => {
              const sep = para.indexOf(": ");
              const headline =
                sep > 0 && sep < 100 ? para.slice(0, sep) : `Item ${i + 1}`;
              const body = sep > 0 && sep < 100 ? para.slice(sep + 2) : para;
              return (
                <Fragment key={i}>
                <li className="grid gap-4 sm:grid-cols-[60px_1fr]">
                  <span
                    aria-hidden
                    className="font-serif text-5xl font-bold leading-none text-muted sm:text-6xl"
                  >
                    {i + 1}
                  </span>
                  <div>
                    <h3 className="font-serif text-2xl font-bold leading-[1.1] sm:text-3xl">
                      {headline}
                    </h3>
                    <p className="mt-3 font-sans text-lg leading-relaxed">
                      {body}
                    </p>
                  </div>
                  {i < post.body.length - 1 && (
                    <span
                      aria-hidden
                      className="col-span-full mt-6 border-b border-rule"
                    />
                  )}
                </li>
                {BRIEF_SIGNUP_ENABLED &&
                  i + 1 === briefSignupAfter(post.body.length) && (
                    <li className="list-none">
                      <NewsletterSignup variant="inline" placement="brief_middle" />
                    </li>
                  )}
                </Fragment>
              );
            })}
          </ol>
        ) : (
          <div className="prose-article mt-8 max-w-2xl">
            {post.body.map((para, i) => (
              <Fragment key={i}>
                <p>
                  <Linked text={para} />
                </p>
                {i + 1 === signupAfter && (
                  <NewsletterSignup variant="inline" placement="article-middle" />
                )}
              </Fragment>
            ))}
          </div>
        )}

        {briefStories.length > 0 && (
          <section className="mt-12 border-t border-ink pt-4">
            <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-ink">
              Latest full stories
            </h2>
            <ul>
              {briefStories.map((p) => (
                <li key={p.slug} className="border-t border-rule py-3 first:border-t-0">
                  <TrackedLink
                    href={`/article/${p.slug}`}
                    placement="brief_stories"
                    slug={p.slug}
                    className="headline-link font-serif text-lg font-bold leading-snug"
                  >
                    {p.title}
                  </TrackedLink>
                  <p className="mt-1 font-sans text-xs uppercase tracking-wider text-muted">
                    {formatDate(p.date)}
                  </p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {post.timeline && <Timeline sections={post.timeline} />}

        {picks && !isMorningBrief && picks[0] && (
          <aside aria-label="Read next" className="mt-10 border border-rule p-5">
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
              Read next
            </p>
            <TrackedLink
              href={`/article/${picks[0].slug}`}
              placement="read_next"
              slug={picks[0].slug}
              className="mt-2 inline-block font-serif text-lg font-bold hover:text-crimson"
            >
              {picks[0].title}
            </TrackedLink>
            <p className="mt-1 font-sans text-sm text-muted">{picks[0].dek}</p>
          </aside>
        )}

        {keepReading.length > 0 && (
          <section className="mt-10 border border-rule p-6">
            <h2 className="mb-2 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
              Keep Reading
            </h2>
            <div>
              {keepReading.map((p) => (
                <ArticleCard
                  key={p.slug}
                  post={p}
                  variant="row"
                  placement={picks ? "keep_reading" : undefined}
                />
              ))}
            </div>
          </section>
        )}

        {sources.length > 0 && (
          <aside className="mt-8 border-t border-rule pt-4">
            <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
              Sources and documents
            </h2>
            <ul className="mt-2 space-y-1 font-sans text-sm text-muted">
              {sources.map((s) => (
                <li key={s.key}>
                  {s.href ? (
                    <a
                      href={s.href}
                      target="_blank"
                      rel={EXTERNAL_REL}
                      className="break-words underline hover:text-crimson"
                    >
                      {s.label}
                    </a>
                  ) : (
                    <span>{s.label}</span>
                  )}
                </li>
              ))}
            </ul>
          </aside>
        )}

        {post.note && (
          <p className="mt-8 border-t border-rule pt-4 font-sans text-sm text-muted">
            <Linked text={post.note} />
          </p>
        )}

        {(() => {
          const hubMap: Record<string, { label: string; href: string }> = {
            "corruption-case": {
              label: "The Trial — full coverage of U.S. v. Owens",
              href: "/corruption-case",
            },
            "data-centers": {
              label: "Data Centers — every Jackson project we track",
              href: "/data-centers",
            },
            [SENATE_TAG]: {
              label: "Mississippi Senate race: where the count stands",
              href: `/${SENATE_RACE.slug}`,
            },
            ...Object.fromEntries(
              SPORTS_SECTIONS.map((s) => [
                s.tag,
                {
                  label: `${s.beat}: our stories and the latest headlines`,
                  href: `/sports/${s.slug}`,
                },
              ]),
            ),
          };
          const hubTag = post.tags?.find((t) => hubMap[t]);
          const hubs = hubTag ? [hubMap[hubTag]] : [];
          // Jackson State has no tag; the same matcher the hub page uses.
          if (isJsuPost(post)) {
            hubs.push({
              label: "Jackson State University: all of our coverage",
              href: JSU_PATH,
            });
          }
          if (isJsuFootballPost(post)) {
            hubs.push({
              label: "Jackson State football schedule 2027",
              href: JSU_FOOTBALL_PATH,
            });
          }
          if (hubs.length === 0) return null;
          return (
            <aside className="mt-10 border border-rule p-5">
              <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
                From this beat
              </p>
              {hubs.map((hub) => (
                <Link
                  key={hub.href}
                  href={hub.href}
                  className="mt-2 block font-serif text-lg font-bold hover:text-crimson"
                >
                  {hub.label} →
                </Link>
              ))}
            </aside>
          );
        })()}

        <footer className="mt-10 border-t border-rule pt-5">
          <ShareBar
            url={absoluteUrl(`/article/${post.slug}`)}
            title={post.title}
          />
          <p className="mt-5 font-sans text-sm text-muted">
            Have something to add to this story? Documents, corrections, or a
            tip?{" "}
            <a
              href={`mailto:${site.email}`}
              className="font-semibold text-crimson hover:text-crimson-bright"
            >
              Reach the newsroom.
            </a>
          </p>
        </footer>
      </article>

      <div className="mt-12">
        <NewsletterSignup variant="block" placement="article-end" />
      </div>

      {/* Last in the page so its spacer keeps the bar off the final content. */}
      {SOCIAL_BAR_ENABLED && <SocialSignupBar />}
    </div>
  );
}
