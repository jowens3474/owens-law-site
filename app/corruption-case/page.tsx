import type { Metadata } from "next";
import Link from "next/link";
import {
  getPostsByTag,
  formatDate,
  readingTime,
  publishedDateTime,
} from "@/lib/posts";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import ArticleImage from "@/app/components/ArticleImage";
import CategoryTag from "@/app/components/CategoryTag";

// Refresh at most daily; deploys rebuild it sooner. Each refresh is a billed
// cache write on Vercel.
export const revalidate = 86400;

const DEK =
  "Complete coverage of U.S. v. Owens, Lumumba, and Banks, the federal bribery prosecution that ended with all five defendants pleading guilty and no trial. Owens got 41 months, Banks 45 and Lumumba 37, and all three report to prison Jan. 4, 2027. Angelique Lee and Sherik Smith await sentencing.";

const FACTS = [
  { label: "Status", value: "Sentenced · 3 of 5, no trial" },
  { label: "Court", value: "U.S. District Court, S.D. Miss." },
  { label: "Courthouse", value: "Thad Cochran, downtown Jackson" },
  { label: "Judge", value: "Daniel P. Jordan III, Chief Judge" },
  { label: "Docket", value: "3:24-cr-103" },
  { label: "Next", value: "Report to prison · Jan 4, 2027" },
];

const DEFENDANTS: {
  name: string;
  role: string;
  counts: string;
  exposure: string;
  posture: string;
  image?: string;
  alt?: string;
  pleaded?: boolean; // pleaded guilty; renders the X overlay and plea styling
}[] = [
  {
    name: "Jody Owens",
    role: "Former Hinds County District Attorney",
    counts: "Sentenced · Nov 5, 2026",
    exposure: "41 months · $100,000 fine",
    posture:
      "Pleaded guilty June 29 to one count of conspiracy and resigned as district attorney. Judge Jordan called him the scheme's ringleader and sentenced him to 41 months, a $100,000 fine and three years of supervised release. Permanently disbarred July 29. Reports to prison Jan. 4, 2027.",
    pleaded: true,
  },
  {
    name: "Chokwe Antar Lumumba",
    role: "Former Mayor, City of Jackson",
    counts: "Sentenced · Nov 20, 2026",
    exposure: "37 months · $50,000 forfeited",
    posture:
      "Pleaded guilty July 6, seven days before trial, to one count of conspiracy. Sentenced to 37 months, the bottom of his guideline range, with one year of supervised release and no fine; he agreed to forfeit $50,000. Disbarred in October. Reports to prison by noon Jan. 4, 2027.",
    image: "/lumumba.jpg",
    alt: "Former Jackson Mayor Chokwe Antar Lumumba.",
    pleaded: true,
  },
  {
    name: "Aaron Banks",
    role: "Former Ward 6 Councilman",
    counts: "Sentenced · Nov 5, 2026",
    exposure: "45 months · $15,000 fine",
    posture:
      "Pleaded guilty July 6, hours after Lumumba, to one count of conspiracy, ending the case with no trial. Sentenced to 45 months, a $15,000 fine and three years of supervised release; two prior convictions raised his guideline range above Owens'. Reports to prison Jan. 4, 2027.",
    image: "/aaron-banks.webp",
    alt: "Former Councilman Aaron Banks.",
    pleaded: true,
  },
];

const COOPERATORS = [
  {
    name: "Angelique Lee",
    role: "Former Councilwoman",
    note: "Resigned and pleaded guilty in August 2024. Not yet sentenced.",
  },
  {
    name: 'Sherik "Marve" Smith',
    role: "Owens's cousin",
    note: "Pleaded guilty in October 2024. Not yet sentenced.",
  },
];

const KEY_DATES: { date: string; text: string; highlight?: boolean }[] = [
  {
    date: "April 2024",
    text: "Lumumba allegedly directs the call moving a submission deadline from April 30 to April 16.",
  },
  {
    date: "Nov 2024",
    text: "Indictment unsealed. First court appearance for all three defendants in Jackson.",
  },
  {
    date: "Feb 2026",
    text: "Government moves to transfer venue to Gulfport, citing pretrial publicity.",
  },
  {
    date: "Apr 1, 2026",
    text: '"I am not moving this trial to Gulfport." — Judge Jordan at status conference.',
    highlight: true,
  },
  {
    date: "May 11, 2026",
    text: "Juror questionnaires mailed to the Northern Division pool. Protective order tightens discovery.",
  },
  {
    date: "May 14, 2026",
    text: "Omnibus order denies all motions to dismiss. Preserves entrapment defense for the jury. § 666 official-act question left for jury instructions.",
    highlight: true,
  },
  {
    date: "May 29, 2026",
    text: "Plea deadline passes. All three defendants keep their not-guilty pleas.",
  },
  {
    date: "Jun 8, 2026",
    text: "Lawyers meet to review juror questionnaires and prepare strike lists.",
  },
  {
    date: "Jun 10, 2026",
    text: "Government withdraws the motion to transfer venue. Trial stays in Jackson.",
    highlight: true,
  },
  {
    date: "Jun 16, 2026",
    text: "Tape-clip designations and objections due. Final pretrial conference.",
  },
  {
    date: "Jun 29, 2026",
    text: "Owens pleads guilty to one count of conspiracy and resigns as Hinds County DA effective July 1. Sentencing initially set for October 15.",
    highlight: true,
  },
  {
    date: "Jul 6, 2026",
    text: "Lumumba pleads guilty on the final pretrial filing deadline. Hours later, Banks pleads too. The case ends five for five, with no trial.",
    highlight: true,
  },
  {
    date: "Nov 5, 2026",
    text: "Owens sentenced to 41 months and a $100,000 fine; Banks to 45 months and a $15,000 fine.",
    highlight: true,
  },
  {
    date: "Nov 20, 2026",
    text: "Lumumba sentenced to 37 months and forfeits $50,000, the last of the three officials indicted together in 2024 to be sentenced.",
    highlight: true,
  },
  {
    date: "Jan 4, 2027",
    text: "Owens, Banks and Lumumba report to prison. Lee and Smith await sentencing.",
    highlight: true,
  },
];

export const metadata: Metadata = {
  title: "The Corruption Case",
  description: DEK,
  alternates: { canonical: "/corruption-case" },
  openGraph: {
    type: "website",
    title: `The Corruption Case | ${site.name}`,
    description: DEK,
    url: absoluteUrl("/corruption-case"),
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `The Corruption Case | ${site.name}`,
    description: DEK,
  },
};


export default function CorruptionCasePage() {
  const articles = getPostsByTag("corruption-case");
  const latest = articles.slice(0, 4);
  const explainers = articles.filter((p) =>
    [
      "what-the-charge-sheet-tells-you",
      "warren-kohlman-jody-owens-defense",
      "the-mayor-who-made-one-phone-call",
      "one-courtroom-three-defendants",
      "lumumba-sentenced-37-months-jackson-bribery-case-wrap-up",
      "the-jackson-bribery-case-a-timeline",
      "the-lot",
    ].includes(p.slug),
  );
  const all = articles;

  const collectionJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: "The Corruption Case",
    description: DEK,
    url: absoluteUrl("/corruption-case"),
    hasPart: articles.map((p) => ({
      "@type": "NewsArticle",
      headline: p.title,
      datePublished: publishedDateTime(p),
      url: absoluteUrl(`/article/${p.slug}`),
    })),
  };

  // FAQ schema — Google's rich results surface for hub pages. Pulls real
  // questions readers search for around this case.
  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: [
      {
        "@type": "Question",
        name: "When does the Owens trial start?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "There will be no trial. All five defendants pleaded guilty. The trial had been set for July 13, 2026, before Chief U.S. District Judge Daniel P. Jordan III, but Jody Owens pleaded guilty June 29, 2026, and Chokwe Antar Lumumba and Aaron Banks both pleaded guilty July 6, 2026.",
        },
      },
      {
        "@type": "Question",
        name: "Who is on trial in the Jackson corruption case?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No one. The case resolved with guilty pleas from all five defendants: Angelique Lee and Sherik Marve Smith in 2024, Jody Owens on June 29, 2026, and Chokwe Antar Lumumba and Aaron Banks on July 6, 2026. Owens and Banks were sentenced Nov. 5, 2026, and Lumumba on Nov. 20, 2026; Lee and Smith await sentencing.",
        },
      },
      {
        "@type": "Question",
        name: "What sentences did they get?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "U.S. District Judge Daniel P. Jordan III sentenced Jody Owens to 41 months in prison and a $100,000 fine and Aaron Banks to 45 months and a $15,000 fine on Nov. 5, 2026, and Chokwe Antar Lumumba to 37 months on Nov. 20, 2026, with no fine and a $50,000 forfeiture. All three report to prison Jan. 4, 2027. Angelique Lee and Sherik Marve Smith have not been sentenced.",
        },
      },
      {
        "@type": "Question",
        name: "What is the docket number?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "3:24-cr-103, in the U.S. District Court for the Southern District of Mississippi, Northern Division.",
        },
      },
      {
        "@type": "Question",
        name: "What are the charges?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The indictment charged bribery, conspiracy, honest services wire fraud, money laundering, and a Travel Act count for the interstate trips, and Owens was also charged with making a false statement: 17 counts spread across the three defendants. Each of the three later pleaded guilty to a single conspiracy count.",
        },
      },
      {
        "@type": "Question",
        name: "What is the defense argument?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "No defense will be presented; the case ended in guilty pleas. Owens had planned an entrapment defense, Lumumba was relying on the McDonnell official-act standard, and Banks argued the vote he was allegedly paid to influence never happened. All three arguments ended, untested, with their pleas.",
        },
      },
      {
        "@type": "Question",
        name: "Where do the jurors come from?",
        acceptedAnswer: {
          "@type": "Answer",
          text: "The jury is drawn from the 18 counties of the U.S. District Court's Northern Division of the Southern District of Mississippi. Hinds County is one of those 18.",
        },
      },
    ],
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      {/* Header */}
      <header className="border-b border-rule pb-8">
        <p className="font-sans text-xs font-bold uppercase tracking-[0.3em] text-crimson">
          Federal Criminal Case · Docket 3:24-cr-103
        </p>
        <h1 className="mt-3 font-serif text-5xl font-black leading-[1.02] sm:text-6xl">
          The Corruption Case
        </h1>
        <p className="mt-4 max-w-3xl font-sans text-xl leading-relaxed text-muted">
          {DEK}
        </p>
      </header>

      {/* Countdown + facts */}
      <section className="mt-8 grid gap-6 md:grid-cols-3">
        <div className="glow-card border border-rule p-6 text-center md:col-span-1">
          <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
            Pleas complete
          </p>
          <p className="mt-2 font-serif text-6xl font-black leading-none text-ink">
            5/5
          </p>
          <p className="mt-1 font-sans text-sm font-bold uppercase tracking-widest">
            guilty pleas · no trial
          </p>
          <p className="mt-4 border-t border-rule pt-3 font-serif text-base">
            3 sentenced · report Jan 4, 2027
          </p>
        </div>

        <div className="glow-card border border-rule p-6 md:col-span-2">
          <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
            At a glance
          </p>
          <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
            {FACTS.map((f) => (
              <div key={f.label}>
                <dt className="font-sans text-xs font-semibold uppercase tracking-wider text-muted">
                  {f.label}
                </dt>
                <dd className="mt-0.5 font-serif text-base font-bold">
                  {f.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* Defendants */}
      <section className="mt-12">
        <h2 className="mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          The Defendants
        </h2>
        <div className="grid gap-6 md:grid-cols-3">
          {DEFENDANTS.map((d) => (
            <article
              key={d.name}
              className="glow-card border border-rule p-5"
            >
              <div className="relative aspect-square w-full overflow-hidden border border-rule">
                {d.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={d.image}
                    alt={d.alt ?? d.name}
                    className={`h-full w-full object-cover ${d.pleaded ? "opacity-40 grayscale" : ""}`}
                  />
                ) : (
                  <div
                    className={`flex h-full w-full items-center justify-center bg-newsprint ${d.pleaded ? "opacity-60" : ""}`}
                  >
                    <span className="font-serif text-5xl font-black text-muted">
                      {d.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")}
                    </span>
                  </div>
                )}
                {d.pleaded && (
                  <>
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      aria-hidden
                      className="absolute inset-0 h-full w-full"
                    >
                      <line
                        x1="10"
                        y1="10"
                        x2="90"
                        y2="90"
                        stroke="var(--color-crimson)"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                      <line
                        x1="90"
                        y1="10"
                        x2="10"
                        y2="90"
                        stroke="var(--color-crimson)"
                        strokeWidth="5"
                        strokeLinecap="round"
                      />
                    </svg>
                    <span className="absolute bottom-0 left-0 right-0 bg-crimson px-2 py-1 text-center font-sans text-xs font-bold uppercase tracking-widest text-newsprint">
                      Pleaded Guilty
                    </span>
                  </>
                )}
              </div>
              <h3 className="mt-4 font-serif text-2xl font-bold leading-tight">
                {d.name}
              </h3>
              <p className="mt-1 font-sans text-xs uppercase tracking-wider text-muted">
                {d.role}
              </p>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 font-sans text-sm font-bold">
                <span>{d.counts}</span>
                <span className="text-crimson">{d.exposure}</span>
              </div>
              <p className="mt-3 font-sans text-sm leading-relaxed">{d.posture}</p>
            </article>
          ))}
        </div>

        <div className="mt-6 border border-rule bg-paper p-5">
          <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
            Pleaded guilty in 2024, awaiting sentencing
          </p>
          <ul className="mt-2 space-y-2 font-sans text-sm">
            {COOPERATORS.map((c) => (
              <li key={c.name}>
                <span className="font-serif font-bold">{c.name}</span>
                <span className="text-muted"> · {c.role}</span>
                <span className="block text-muted">{c.note}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Latest coverage */}
      <section className="mt-14">
        <div className="mb-5 flex items-end justify-between border-b border-ink pb-1">
          <h2 className="font-sans text-xs font-bold uppercase tracking-widest text-ink">
            Latest Coverage
          </h2>
          <Link
            href="#all-coverage"
            className="font-sans text-xs font-bold uppercase tracking-widest text-crimson hover:text-crimson-bright"
          >
            All articles ↓
          </Link>
        </div>
        <div className="grid gap-8 md:grid-cols-2">
          {latest.map((p) => (
            <Link
              key={p.slug}
              href={`/article/${p.slug}`}
              className="group block"
            >
              {p.image && (
                <ArticleImage
                  post={p}
                  label={p.category}
                  sizes="(max-width: 768px) 100vw, 480px"
                  className="mb-3 aspect-[16/9] w-full"
                />
              )}
              <CategoryTag plain category={p.category} />
              <h3 className="mt-1 font-serif text-2xl font-bold leading-[1.1] group-hover:text-crimson">
                {p.title}
              </h3>
              <p className="mt-2 font-sans text-base leading-relaxed text-muted">
                {p.dek}
              </p>
              <p className="mt-2 font-sans text-xs uppercase tracking-wider text-muted">
                {formatDate(p.date)} · {readingTime(p)} min read
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* Timeline */}
      <section className="mt-14">
        <h2 className="mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          Key Dates
        </h2>
        <ol className="space-y-3 border-l border-rule pl-6">
          {KEY_DATES.map((e, i) => (
            <li
              key={i}
              className={`relative ${e.highlight ? "border-l-4 border-crimson pl-3 -ml-5" : ""}`}
            >
              <p
                className={`font-sans text-xs font-bold uppercase tracking-widest ${
                  e.highlight ? "text-crimson" : "text-muted"
                }`}
              >
                {e.date}
              </p>
              <p className="mt-0.5 font-sans text-base leading-snug">
                {e.text}
              </p>
            </li>
          ))}
        </ol>
        <p className="mt-4 font-sans text-sm text-muted">
          Need more detail? See{" "}
          <Link
            href="/article/the-jackson-bribery-case-a-timeline"
            className="font-bold text-crimson hover:text-crimson-bright"
          >
            our full chronology
          </Link>
          .
        </p>
      </section>

      {/* Explainers */}
      {explainers.length > 0 && (
        <section className="mt-14">
          <h2 className="mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
            Explainers & Analysis
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {explainers.map((p) => (
              <Link
                key={p.slug}
                href={`/article/${p.slug}`}
                className="glow-card block border border-rule p-5"
              >
                <p className="font-sans text-xs uppercase tracking-widest text-muted">
                  {formatDate(p.date)}
                </p>
                <h3 className="mt-1 font-serif text-xl font-bold leading-tight">
                  {p.title}
                </h3>
                <p className="mt-2 font-sans text-sm leading-relaxed text-muted">
                  {p.dek}
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* All coverage */}
      <section id="all-coverage" className="mt-14 scroll-mt-8">
        <h2 className="mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          All Coverage
        </h2>
        <ol className="divide-y divide-rule border-y border-ink">
          {all.map((p) => (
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
        <p className="mt-4 font-sans text-sm text-muted">
          {all.length} article{all.length === 1 ? "" : "s"} on the corruption
          case. New coverage is added automatically as filings drop.
        </p>
      </section>
    </div>
  );
}
