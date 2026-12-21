import { preloadArticleFont } from "@/app/components/preloadArticleFont";
import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { getAllRulings } from "@/lib/rulings";
import Wordmark from "@/app/components/Wordmark";

const description = `About ${site.name}: independent business, economics, and development reporting from Jackson, Mississippi. Our mission, editorial standards, AI policy, corrections, and how to send a tip.`;

export const metadata: Metadata = {
  title: "About",
  description,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    title: `About ${site.name}`,
    description,
    url: absoluteUrl("/about"),
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `About ${site.name}`,
    description,
  },
};

export default function AboutPage() {
  preloadArticleFont();
  // The court rulings clause waits for the first published ruling.
  const hasRulings = getAllRulings().length > 0;
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <header className="border-b border-rule pb-5">
        <p className="font-sans text-xs font-bold uppercase tracking-wide text-crimson sm:tracking-[0.3em]">
          About
        </p>
        <h1 className="mt-2 font-serif text-4xl font-black sm:text-5xl">
          <Wordmark />
        </h1>
        <p className="mt-3 font-sans text-xl text-muted">
          {site.tagline}
        </p>
      </header>

      <section
        id="mission"
        aria-labelledby="mission-heading"
        className="mt-8 scroll-mt-20 border-l-4 border-crimson bg-paper px-5 py-6 sm:px-7"
      >
        <h2
          id="mission-heading"
          className="font-sans text-xs font-bold uppercase tracking-widest text-crimson"
        >
          Our mission
        </h2>
        <p className="mt-3 text-balance font-serif text-xl font-bold leading-snug text-ink sm:text-2xl">
          {site.mission}
        </p>
        <ul className="mt-6 space-y-3 font-sans text-base leading-relaxed text-ink">
          <li>
            <strong>We follow the money.</strong> When public money is
            involved, we report what it costs, who pays, and who benefits, or
            say that the documents do not show it.
          </li>
          <li>
            <strong>We explain the rules.</strong>{" "}
            <Link
              href="/laws"
              className="font-bold text-crimson underline underline-offset-2 hover:text-crimson-bright"
            >
              What Passed
            </Link>{" "}
            explains the new Mississippi laws that matter most to Jackson in
            plain words
            {hasRulings && (
              <>
                , and{" "}
                <Link
                  href="/rulings"
                  className="font-bold text-crimson underline underline-offset-2 hover:text-crimson-bright"
                >
                  What the Courts Decided
                </Link>{" "}
                does the same for Mississippi Supreme Court and Court of
                Appeals rulings
              </>
            )}
            .
          </li>
          <li>
            <strong>We tell you what is coming.</strong>{" "}
            <Link
              href="/pipeline"
              className="font-bold text-crimson underline underline-offset-2 hover:text-crimson-bright"
            >
              The Pipeline
            </Link>{" "}
            tracks the development projects, bonds, rate cases, and ballot
            questions we are following, with the dates that will decide them.
          </li>
          <li>
            <strong>We open the record.</strong>{" "}
            <Link
              href="/meetings"
              className="font-bold text-crimson underline underline-offset-2 hover:text-crimson-bright"
            >
              The Record
            </Link>{" "}
            makes what is said at the Jackson City Council meetings we have
            transcribed searchable.
          </li>
          <li>
            <strong>We fix mistakes in public.</strong> Corrections to our
            articles are listed at{" "}
            <Link
              href="/corrections"
              className="font-bold text-crimson underline underline-offset-2 hover:text-crimson-bright"
            >
              /corrections
            </Link>
            .
          </li>
        </ul>
      </section>

      <div className="prose-article mt-8">
        <p>
          {site.name} is an independent newsroom covering business, economics,
          and development in and around {site.city}. We work like a research
          desk: we read the filings, budgets, bond documents, contracts, and
          agendas that decide what gets built and who pays for it, and we
          publish what they say before it turns up in a press release.
        </p>
        <p>
          Two promises. First, information you would not otherwise obtain,
          ahead of the crowd. Second, a clear view of what is coming: the
          projects, votes, rate changes, and deadlines on the calendar, so
          readers can see the metro&rsquo;s next two years before they
          arrive. The{" "}
          <Link
            href="/pipeline"
            className="font-bold text-crimson hover:text-crimson-bright"
          >
            Pipeline
          </Link>{" "}
          is where we keep that calendar.
        </p>
        <p>
          We are reader-supported and beholden to no party, donor, chamber,
          or development authority.
        </p>
      </div>

      <section className="mt-12">
        <h2 className="mb-3 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          What we cover
        </h2>
        <ul className="mt-4 space-y-3 text-base leading-relaxed">
          <li>
            <Link
              href="/category/business"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Business
            </Link>{" "}
            <span className="text-muted">·</span> Companies, deals, jobs, and capital moving through metro Jackson, reported from the filings before the press release.
          </li>
          <li>
            <Link
              href="/category/economy"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Economy
            </Link>{" "}
            <span className="text-muted">·</span> Budgets, taxes, rates, wages, and the numbers that decide what Jackson can afford.
          </li>
          <li>
            <Link
              href="/category/development"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Development
            </Link>{" "}
            <span className="text-muted">·</span> What is being built, what is proposed, and what is stuck: projects, permits, incentives, and the votes that move them.
          </li>
          <li>
            <Link
              href="/pipeline"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              The Pipeline
            </Link>{" "}
            <span className="text-muted">·</span> Our running tracker of every project and money decision on the calendar, with the dates that will decide them.
          </li>
          <li>
            <Link
              href="/category/real-estate"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Real estate
            </Link>{" "}
            <span className="text-muted">·</span> Home sales, rents, land, and the neighborhoods on the move.
          </li>
          <li>
            <Link
              href="/data-centers"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Data Centers
            </Link>{" "}
            <span className="text-muted">·</span> The AI-infrastructure rush into Mississippi: Saxum, Prado AI, AWS, and the water, power, and zoning fights that come with it.
          </li>
          <li>
            <Link
              href="/jackson-state"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Jackson State
            </Link>{" "}
            <span className="text-muted">·</span> Tigers football, the president&rsquo;s office and the IHL board, the budget, the campus and the stadium.
          </li>
          <li>
            <Link
              href="/category/politics"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Politics
            </Link>{" "}
            <span className="text-muted">·</span> City Hall, the county, the Capitol, and the money behind the votes.
          </li>
          <li>
            <Link
              href="/category/general-news"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              General news
            </Link>{" "}
            <span className="text-muted">·</span> Courts, public safety, and the rest of the capital city.
          </li>
          <li>
            <Link
              href="/corruption-case"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Corruption Case Archive
            </Link>{" "}
            <span className="text-muted">·</span> The federal case against DA Jody Owens, former Mayor Chokwe Antar Lumumba, and former Councilman Aaron Banks, from indictment through the guilty pleas and sentencing.
          </li>
          <li>
            <Link
              href="/explainers"
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              Explainers
            </Link>{" "}
            <span className="text-muted">·</span> Background pieces, profiles, and analysis for anyone arriving mid-story.
          </li>
        </ul>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          How we work
        </h2>
        <div className="prose-article mt-4">
          <p>
            <strong>Attribution.</strong> Every concrete claim &mdash; names,
            dates, dollar figures, quotes, court rulings, vote counts &mdash;
            is sourced in-line, by outlet, in the article itself. If we got it
            from Mississippi Today or WLBT or a court filing, we say so on the
            same page.
          </p>
          <p>
            <strong>Original documents over press summaries.</strong> When
            possible, we read the court filing, the city agenda, or the
            regulatory order directly and link to it. The Wire&rsquo;s value
            is helping readers understand the document, not paraphrasing
            someone else&rsquo;s read of it.
          </p>
          <p>
            <strong>AI desks, with disclosure.</strong> Most of the
            Wire&rsquo;s daily coverage is researched, drafted, and
            published by AI desks that work from public documents under
            rules the publisher sets: every fact must come from a source
            the desk read, and every claim is attributed. Stories go out on
            their own. An AI standards check then reviews each one against
            its sources, the same day or the next, and the publisher
            decides every correction it flags. If you ever see something on
            the Wire that looks like a hallucination or a fabricated quote,
            write us; we want to know immediately.
          </p>
          <p>
            <strong>Sources are protected.</strong> If you send a tip or a
            document, your identity stays with the Wire. We will publish or
            redact at your request.
          </p>
        </div>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          Corrections &amp; methodology
        </h2>
        <p className="mt-4 text-base leading-relaxed">
          When we get something wrong, we fix it at the top of the affected
          article and append a dated correction note. We do not quietly
          edit. The public list of every correction we&rsquo;ve issued is at{" "}
          <Link
            href="/corrections"
            className="font-bold text-crimson hover:text-crimson-bright"
          >
            /corrections
          </Link>
          .
        </p>
        <p className="mt-3 text-base leading-relaxed">
          For the long-form version of how a Wire article is built &mdash;
          source policy, AI disclosure, what we monitor, what we don&rsquo;t
          do &mdash; see{" "}
          <Link
            href="/methodology"
            className="font-bold text-crimson hover:text-crimson-bright"
          >
            /methodology
          </Link>
          .
        </p>
        <p className="mt-3 text-base leading-relaxed">
          To request a correction, email{" "}
          <a
            href={`mailto:${site.email}?subject=Correction%20request`}
            className="font-bold text-crimson hover:text-crimson-bright"
          >
            {site.email}
          </a>{" "}
          with a link to the article and the specific factual error.
        </p>
      </section>

      <section className="mt-12 border border-rule bg-paper p-6">
        <h2 className="font-serif text-2xl font-bold">Send us a tip</h2>
        <p className="mt-2 font-sans text-muted">
          Leaked documents, a meeting we should be at, or a number that does
          not add up? We protect our sources and read everything.
        </p>
        <a
          href={`mailto:${site.email}`}
          className="mt-4 inline-block bg-ink px-5 py-2.5 font-sans text-sm font-bold uppercase tracking-wide text-newsprint transition-colors hover:bg-crimson"
        >
          {site.email}
        </a>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          Ownership
        </h2>
        <p className="mt-4 text-base leading-relaxed">
          The Jackson Wire is owned by Jackson Wire Partnership.
        </p>
      </section>

      <section className="mt-12">
        <h2 className="mb-3 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          Who runs the Wire
        </h2>
        <div className="prose-article mt-4">
          <p>
            Every article is published under the editorial responsibility of{" "}
            <Link
              href={site.editor.path}
              className="font-bold text-crimson hover:text-crimson-bright"
            >
              {site.editor.name}
            </Link>
            , the Wire&rsquo;s editor of record. The byline reads
            &ldquo;Jackson Wire Staff&rdquo; because the desks that research
            and draft the stories are AI; the rules they follow, the beats
            they cover, and every correction are his.
          </p>
        </div>
      </section>
    </div>
  );
}
