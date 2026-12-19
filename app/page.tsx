import Link from "next/link";
import {
  type Post,
  getAllPosts,
  getFeaturedPost,
  getTodaysBrief,
  formatDate,
  readingTime,
} from "@/lib/posts";

// Refresh at most hourly so a future-dated article reaches the front page on
// its date even on a day without a deploy. Each refresh is a billed cache
// write on Vercel, so keep this window long.
export const revalidate = 3600;
import { site } from "@/lib/site";
import {
  SENATE_RACE,
  apDateTimeCT,
  senateBannerHeadline,
} from "@/lib/senate-race";
import ArticleImage from "./components/ArticleImage";
import Sidebar from "./components/Sidebar";
import ComingUp from "./components/ComingUp";
import LawsRail from "./components/LawsRail";
import RulingsRail from "./components/RulingsRail";
import CategoryTag from "./components/CategoryTag";
import NewsletterSignup from "./components/NewsletterSignup";
import { HOME_LEAD_SIGNUP_ENABLED } from "@/lib/signup-experiment";

function SectionHeading({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
      {children}
    </h2>
  );
}

function LatestList({ posts }: { posts: Post[] }) {
  return (
    <div className="divide-y divide-rule">
      {posts.map((post) => (
        <article key={post.slug} className="py-4 first:pt-0">
          <h3 className="font-serif text-lg font-bold leading-tight">
            <Link href={`/article/${post.slug}`} className="headline-link">
              {post.title}
            </Link>
          </h3>
          <p className="mt-1.5 font-sans text-[0.7rem] uppercase tracking-wider text-muted">
            {formatDate(post.date)}
          </p>
        </article>
      ))}
    </div>
  );
}

function EmptyFrontPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-24 text-center">
      <p className="font-sans text-sm font-bold uppercase tracking-widest text-crimson">
        Premiere Edition
      </p>
      <h1 className="mt-3 font-serif text-4xl font-black leading-tight sm:text-5xl">
        The presses are warming up.
      </h1>
      <p className="mt-5 font-sans text-lg leading-relaxed text-muted">
        {site.name} is just getting started. Our first reporting on Jackson
        business, economics, and development is on the way — check back soon.
      </p>
      <a
        href={`mailto:${site.email}`}
        className="mt-8 inline-block bg-ink px-6 py-3 font-sans text-sm font-bold uppercase tracking-wide text-newsprint transition-colors hover:bg-crimson"
      >
        Got a tip? Get in touch
      </a>
    </div>
  );
}

export default function Home() {
  const lead = getFeaturedPost();
  const todaysBrief = getTodaysBrief();

  // Brand-new site with nothing published yet.
  if (!lead) return <EmptyFrontPage />;

  const allRest = getAllPosts().filter(
    (p) => p.slug !== lead.slug && p.slug !== todaysBrief?.slug,
  );
  const hasMore = allRest.length > 6 + 8;

  // The right rail carries the next six stories; the "More coverage" grid
  // below draws independently from `allRest` so it isn't starved by the
  // rail's slice.
  const railItems = allRest.slice(0, 6);
  const moreItems = allRest.slice(6, 6 + 8);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      {/* Senate count tracker banner. Fixed content and no images, so it takes
          its height at first paint and does not shift the lead below it. */}
      {SENATE_RACE.showBanner && (
        <Link
          href={`/${SENATE_RACE.slug}`}
          className="mb-6 block border-y-2 border-crimson bg-paper px-4 py-3 hover:bg-white"
        >
          <p className="flex items-center gap-2 font-sans text-[0.68rem] font-bold uppercase tracking-widest text-crimson">
            <span aria-hidden="true" className="inline-block h-2 w-2 rounded-full bg-crimson" />
            Count tracker · Mississippi Senate race
          </p>
          <h2 className="mt-1 text-balance font-serif text-xl font-bold leading-tight text-ink sm:text-2xl">
            {senateBannerHeadline()}
          </h2>
          <p className="mt-1 font-sans text-xs text-muted">
            Updated {apDateTimeCT(SENATE_RACE.lastUpdated)}
          </p>
        </Link>
      )}

      {/* Today's brief, if published */}
      {todaysBrief && (
        <>
          <Link
            href={`/article/${todaysBrief.slug}`}
            className="mb-6 block border-l-4 border-ink py-2 pl-4"
          >
            <p className="font-sans text-[0.68rem] font-bold uppercase tracking-widest text-crimson">
              The Brief · {formatDate(todaysBrief.date)}
            </p>
            <h2 className="mt-1 font-serif text-xl font-bold leading-tight text-ink">
              {todaysBrief.title.replace(/^Morning Brief:\s*/, "")}
            </h2>
            <p className="mt-1 font-sans text-sm leading-relaxed text-muted">
              {todaysBrief.dek}
            </p>
          </Link>
          <div className="hairline mb-8" />
        </>
      )}

      <div className="grid gap-10 lg:grid-cols-12">
        {/* Lead package */}
        <div className="lg:col-span-8">
          <article>
            <CategoryTag category={lead.category} />
            <h1 className="mt-1 text-balance font-serif text-4xl font-bold leading-[1.05] text-ink sm:text-5xl lg:text-[3.25rem]">
              <Link href={`/article/${lead.slug}`} className="headline-link">
                {lead.title}
              </Link>
            </h1>
            <p className="mt-4 max-w-3xl font-sans text-[17px] leading-relaxed text-muted">
              {lead.dek}
            </p>
            <p className="mt-4 font-sans text-xs uppercase tracking-wider text-muted">
              By {lead.author} · {formatDate(lead.date)} · {readingTime(lead)}{" "}
              min read
            </p>

            {lead.image && (
              <Link href={`/article/${lead.slug}`} className="mt-6 block">
                <ArticleImage
                  post={lead}
                  preload
                  sizes="(max-width: 1024px) 100vw, 768px"
                  className="aspect-[16/9] w-full"
                />
                {lead.imageAlt && (
                  <span className="mt-1.5 block border-t border-rule pt-1.5 font-sans text-xs text-muted">
                    {lead.imageAlt}
                  </span>
                )}
              </Link>
            )}
          </article>

          {HOME_LEAD_SIGNUP_ENABLED && (
            <div className="mt-8 lg:hidden">
              <NewsletterSignup variant="inline" placement="home_lead" />
            </div>
          )}

          {/* On phones the rail stacks below this column, which buried the
              newest stories under eight older ones. Show them here first;
              the rail's copy appears once the two-column layout kicks in. */}
          {railItems.length > 0 && (
            <section className="mt-10 lg:hidden">
              <SectionHeading>Latest</SectionHeading>
              <LatestList posts={railItems} />
            </section>
          )}

          {/* Full-width double rule before "More coverage" */}
          {moreItems.length > 0 && (
            <div className="mt-12 border-b-4 border-double border-ink" />
          )}

          {moreItems.length > 0 && (
            <section className="mt-8">
              <SectionHeading>More coverage</SectionHeading>
              <div
                className={`grid gap-8 ${
                  moreItems.length < 3
                    ? "sm:grid-cols-2"
                    : "sm:grid-cols-2 lg:grid-cols-4 lg:[&>*:not(:nth-child(4n+1))]:border-l lg:[&>*:not(:nth-child(4n+1))]:border-rule lg:[&>*:not(:nth-child(4n+1))]:pl-5"
                }`}
              >
                {moreItems.map((post) => (
                  <article key={post.slug}>
                    <CategoryTag category={post.category} />
                    <h3 className="mt-1 font-serif text-xl font-bold leading-tight">
                      <Link href={`/article/${post.slug}`} className="headline-link">
                        {post.title}
                      </Link>
                    </h3>
                    <p className="mt-2 font-sans text-sm leading-relaxed text-muted">
                      {post.dek}
                    </p>
                    <p className="mt-2 font-sans text-[0.7rem] uppercase tracking-wider text-muted">
                      {formatDate(post.date)} · {readingTime(post)} min read
                    </p>
                  </article>
                ))}
              </div>
              {hasMore && (
                <div className="mt-10 flex justify-center">
                  <Link
                    href="/archive"
                    className="glow-card border border-rule px-6 py-3.5 font-sans text-sm font-bold uppercase tracking-wide hover:text-crimson"
                  >
                    All articles ({allRest.length}) →
                  </Link>
                </div>
              )}
            </section>
          )}
        </div>

        {/* Right rail */}
        <div className="lg:col-span-4 lg:border-l lg:border-rule lg:pl-6">
          {railItems.length > 0 && (
            <section className="hidden lg:block">
              <SectionHeading>Latest</SectionHeading>
              <LatestList posts={railItems} />
            </section>
          )}

          <div className="mt-10">
            <ComingUp />
          </div>

          <div className="mt-10">
            <LawsRail />
          </div>

          <RulingsRail />

          <div className="mt-10">
            <Sidebar />
          </div>
        </div>
      </div>
    </div>
  );
}
