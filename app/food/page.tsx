import type { Metadata } from "next";
import Link from "next/link";
import { getListItems, getLists, getPassportSpotIds } from "@/lib/food";
import { SPORTS_SHARE_IMAGE } from "@/lib/sports";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import { TriedCount } from "./components/TriedChecklist";

// Refresh at most daily; deploys rebuild it sooner. Each refresh is a billed
// cache write on Vercel.
export const revalidate = 86400;

const TITLE = "Best of Jackson: Food";
const DEK =
  "Top 10 lists for coffee, restaurants and burgers in and around Jackson, with directions to every spot and a checklist to keep track of the ones you have tried.";
const HUB_NOTE =
  "Most of these are starter picks from local guides. Jason is visiting the spots and will add his own notes.";
const NO_JS_NOTE = "The Tried It checklist needs JavaScript turned on.";

// The root layout's share image is replaced by any page that sets its own
// openGraph or twitter, so this page names the image outright.
export const metadata: Metadata = {
  title: TITLE,
  description: DEK,
  alternates: { canonical: "/food" },
  openGraph: {
    type: "website",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
    url: absoluteUrl("/food"),
    siteName: site.name,
    images: [SPORTS_SHARE_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
    images: [SPORTS_SHARE_IMAGE],
  },
};

export default function FoodPage() {
  const lists = getLists();
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${TITLE} | ${site.name}`,
    description: DEK,
    url: absoluteUrl("/food"),
    hasPart: lists.map((l) => ({
      "@type": "WebPage",
      name: l.title,
      url: absoluteUrl(`/food/${l.slug}`),
    })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="border-b border-rule pb-5">
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
          Food
        </p>
        <h1 className="mt-1 font-serif text-4xl font-black sm:text-5xl">
          Best of Jackson
        </h1>
        <p className="mt-2 max-w-2xl font-sans text-lg text-muted">{DEK}</p>
        <p className="mt-3 font-sans text-sm font-bold text-ink">
          <TriedCount spotIds={getPassportSpotIds()} prefix="Your passport: " />
        </p>
      </header>

      <ul className="mt-8 grid gap-4 sm:grid-cols-3">
        {lists.map((l) => {
          const items = getListItems(l);
          return (
            <li key={l.slug}>
              <Link
                href={`/food/${l.slug}`}
                className="block h-full border border-rule bg-paper p-4 hover:border-crimson focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
              >
                <span className="block font-serif text-2xl font-bold leading-snug">
                  {l.title}
                </span>
                <span className="mt-2 block font-sans text-base leading-relaxed">
                  No. 1: {items[0]?.place.name}
                  {items[0]?.place.status === "closed" && " (closed)"}
                </span>
                <span className="mt-3 block font-sans text-sm font-bold text-crimson">
                  <TriedCount spotIds={items.map((i) => i.place.id)} />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>

      <noscript>
        <p className="mt-4 font-sans text-sm text-muted">{NO_JS_NOTE}</p>
      </noscript>

      <p className="mt-8 max-w-2xl font-sans text-base text-muted">{HUB_NOTE}</p>
      <p className="mt-3 border-t border-rule pt-5 font-sans text-sm text-muted">
        Know a place that belongs on a list?{" "}
        <a
          href={`mailto:${site.email}?subject=${encodeURIComponent("Food suggestion")}`}
          className="font-semibold text-crimson hover:text-crimson-bright"
        >
          Suggest a spot.
        </a>
      </p>
    </div>
  );
}
