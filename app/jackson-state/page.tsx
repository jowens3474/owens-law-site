import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts, publishedDateTime, formatDate, readingTime } from "@/lib/posts";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { JSU_PATH, JSU_SECTIONS, groupJsuPosts } from "@/lib/jackson-state";
import ArticleCard from "@/app/components/ArticleCard";

// Refresh at most daily; deploys rebuild it sooner. Each refresh is a billed
// cache write on Vercel.
export const revalidate = 86400;

const TITLE = "Jackson State News: Football, Leadership, Stadium, IHL";
const DEK =
  "The Jackson Wire's coverage of Jackson State University: Tigers football, the president's office and the IHL board, the budget, the campus and the stadium.";

export const metadata: Metadata = {
  title: TITLE,
  description: DEK,
  alternates: { canonical: JSU_PATH },
  openGraph: {
    type: "website",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
    url: absoluteUrl(JSU_PATH),
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
  },
};

const LATEST_LIMIT = 12;

const H2 =
  "mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink";

export default function JacksonStatePage() {
  const groups = groupJsuPosts(getAllPosts());
  // The topic sections stay complete; the latest list and the structured data
  // show only the newest stories.
  const latest = groups.latest.slice(0, LATEST_LIMIT);

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "Jackson State University coverage",
    description: DEK,
    url: absoluteUrl(JSU_PATH),
    hasPart: latest.map((p) => ({
      "@type": "NewsArticle",
      headline: p.title,
      datePublished: publishedDateTime(p),
      url: absoluteUrl(`/article/${p.slug}`),
    })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />

      <header className="border-b border-rule pb-8">
        <p className="font-sans text-xs font-bold uppercase tracking-[0.3em] text-crimson">
          The Beat · Jackson State University
        </p>
        <h1 className="mt-3 font-serif text-5xl font-black leading-[1.02] sm:text-6xl">
          Jackson State University
        </h1>
        <p className="mt-4 max-w-3xl font-sans text-xl leading-relaxed text-muted">
          {DEK}
        </p>
        <p className="mt-3 font-sans text-sm">
          <Link
            href="/jackson-state-football-schedule"
            className="font-bold text-crimson hover:text-crimson-bright"
          >
            Jackson State football schedule 2027
          </Link>
        </p>
      </header>

      <section className="mt-8 max-w-3xl">
        <h2 className={H2}>About this beat</h2>
        <p className="font-sans text-base leading-relaxed">
          Jackson State University is a standing beat at The Jackson Wire. We
          cover its athletics, its administration and leadership, campus
          development, institutional affairs, alumni, research and the
          public-interest questions that come with a state university in the
          capital city. Every fact on this page lives in the stories linked
          below, each with its own sourcing and corrections.
        </p>
      </section>

      <section className="mt-12">
        <h2 className={H2}>Latest JSU coverage</h2>
        {latest.length > 0 ? (
          <div>
            {latest.map((p) => (
              <ArticleCard key={p.slug} post={p} variant="row" />
            ))}
          </div>
        ) : (
          <p className="font-sans text-base text-muted">
            No Jackson State stories are published yet. New coverage is added
            automatically.
          </p>
        )}
      </section>

      {JSU_SECTIONS.map((s) => {
        const posts = groups[s.id];
        if (posts.length === 0) return null;
        return (
          <section key={s.id} id={s.id} className="mt-14 scroll-mt-8">
            <h2 className={H2}>{s.heading}</h2>
            <p className="-mt-2 mb-4 font-sans text-sm text-muted">{s.blurb}</p>
            <ol className="divide-y divide-rule border-y border-ink">
              {posts.map((p) => (
                <li key={p.slug} className="py-4">
                  <Link
                    href={`/article/${p.slug}`}
                    className="grid grid-cols-[100px_1fr] gap-4 sm:grid-cols-[140px_1fr_auto] hover:text-crimson"
                  >
                    <span className="font-sans text-xs font-semibold uppercase tracking-wider text-muted">
                      {formatDate(p.date)}
                    </span>
                    <span className="font-serif text-lg font-bold leading-snug">
                      {p.title}
                    </span>
                    <span className="hidden font-sans text-xs uppercase tracking-wider text-muted sm:block">
                      {readingTime(p)} min
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </section>
        );
      })}
    </div>
  );
}
