import type { Metadata } from "next";
import Link from "next/link";
import { GUIDES, GUIDE_GROUPS } from "@/lib/guides";
import { formatDay } from "@/lib/central-time";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";

// Refresh at most daily; deploys rebuild it sooner. Each refresh is a billed
// cache write on Vercel.
export const revalidate = 86400;

const TITLE = "Jackson, MS Guides: City Services, Schools, Public Safety";
const DEK =
  "Standing reference pages from The Jackson Wire on city services, local government, schools, public safety and sports in Jackson. Each one names its sources.";

export const metadata: Metadata = {
  title: TITLE,
  description: DEK,
  alternates: { canonical: "/guides" },
  openGraph: {
    type: "website",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
    url: absoluteUrl("/guides"),
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
  },
};

export default function GuidesPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `Jackson Guides | ${site.name}`,
    description: DEK,
    url: absoluteUrl("/guides"),
    hasPart: GUIDES.map((g) => ({
      "@type": "WebPage",
      name: g.label,
      url: absoluteUrl(g.href),
    })),
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="border-b border-rule pb-5">
        <p className="font-sans text-xs font-bold uppercase tracking-[0.3em] text-crimson">
          Reference
        </p>
        <h1 className="mt-3 font-serif text-4xl font-black sm:text-5xl">
          Jackson Guides
        </h1>
        <p className="mt-3 font-sans text-lg text-muted">{DEK}</p>
      </header>

      {GUIDE_GROUPS.map((group) => (
        <section key={group} className="mt-10">
          <h2 className="border-b border-rule pb-2 font-sans text-xs font-bold uppercase tracking-[0.2em] text-crimson">
            {group}
          </h2>
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            {GUIDES.filter((g) => g.group === group).map((g) => (
              <li key={g.href}>
                <Link
                  href={g.href}
                  className="block h-full border border-rule p-4 hover:border-crimson focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
                >
                  <span className="block font-serif text-xl font-bold leading-snug">
                    {g.label}
                  </span>
                  <span className="mt-2 block font-sans text-base leading-relaxed">
                    {g.summary}
                  </span>
                  <span className="mt-2 block font-sans text-sm text-muted">
                    {g.checked
                      ? `Facts last checked ${formatDay(g.checked, { weekday: false })}.`
                      : g.liveNote}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}

      <p className="mt-6 border-t border-rule pt-5 font-sans text-sm text-muted">
        See something out of date on a guide?{" "}
        <a
          href={`mailto:${site.email}`}
          className="font-semibold text-crimson hover:text-crimson-bright"
        >
          Tell the newsroom.
        </a>
      </p>
    </div>
  );
}
