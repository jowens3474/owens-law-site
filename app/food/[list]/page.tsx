import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  directionsUrl,
  getList,
  getListAreas,
  getListItems,
  getLists,
  STARTER_NOTE,
  type FoodListItem,
} from "@/lib/food";
import { formatDay } from "@/lib/central-time";
import { SPORTS_SHARE_IMAGE } from "@/lib/sports";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import AreaFilter from "../components/AreaFilter";
import { TriedProgress, TriedToggle } from "../components/TriedChecklist";

// Refresh at most daily; deploys rebuild it sooner. Each refresh is a billed
// cache write on Vercel.
export const revalidate = 86400;
// The lists are fixed at build; new ones arrive by commit and deploy. Unknown
// slugs get the prerendered 404 and write nothing to the cache.
export const dynamicParams = false;

const NO_JS_NOTE =
  "The Tried It checklist and the neighborhood filter need JavaScript turned on. The full list is below.";

export function generateStaticParams() {
  return getLists().map((l) => ({ list: l.slug }));
}

function describe(title: string): string {
  return `${title}, ranked, with addresses, directions and a checklist of the ones you have tried. ${site.name}.`;
}

export async function generateMetadata({
  params,
}: PageProps<"/food/[list]">): Promise<Metadata> {
  const { list: slug } = await params;
  const list = getList(slug);
  if (!list) return {};
  const title = `${list.seoTitle} | ${site.name}`;
  const description = describe(list.title);
  return {
    title: list.seoTitle,
    description,
    alternates: { canonical: `/food/${list.slug}` },
    openGraph: {
      type: "website",
      title,
      description,
      url: absoluteUrl(`/food/${list.slug}`),
      siteName: site.name,
      images: [SPORTS_SHARE_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [SPORTS_SHARE_IMAGE],
    },
  };
}

function Entry({ item }: { item: FoodListItem }) {
  const { place } = item;
  return (
    <div className="flex gap-4">
      <span
        aria-hidden="true"
        className="w-10 shrink-0 text-right font-serif text-4xl font-black leading-none text-crimson"
      >
        {item.rank}
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-serif text-2xl font-bold leading-snug">
          <span className="sr-only">No. {item.rank}: </span>
          {place.name}
          {place.status === "closed" && (
            <span className="ml-2 inline-block border border-crimson px-1.5 py-0.5 align-middle font-sans text-xs font-bold uppercase tracking-wider text-crimson">
              Closed
            </span>
          )}
        </h2>
        <p className="mt-1 font-sans text-xs font-bold uppercase tracking-widest text-muted">
          {place.area}
        </p>
        <p className="mt-1 font-sans text-sm text-muted">{place.address}</p>
        <p className="mt-2 font-sans text-base leading-relaxed text-ink">
          {item.knownFor}
        </p>
        {item.jasonsNote && (
          <div className="mt-3 border-l-2 border-crimson pl-3">
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
              Jason&apos;s note
              {item.visited && (
                <span className="font-semibold normal-case tracking-normal text-muted">
                  {" "}
                  · Visited {formatDay(item.visited, { weekday: false })}
                </span>
              )}
            </p>
            <p className="mt-1 font-sans text-base leading-relaxed text-ink">
              {item.jasonsNote}
            </p>
          </div>
        )}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <TriedToggle spotId={place.id} name={place.name} />
          <a
            href={directionsUrl(place)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Directions to ${place.name}`}
            className="inline-flex min-h-11 items-center border border-rule px-3 font-sans text-xs font-bold uppercase tracking-wider text-ink transition-colors hover:border-ink hover:text-crimson focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-crimson"
          >
            Directions
          </a>
        </div>
      </div>
    </div>
  );
}

export default async function FoodListPage({ params }: PageProps<"/food/[list]">) {
  const { list: slug } = await params;
  const list = getList(slug);
  if (!list) notFound();

  const items = getListItems(list);
  const url = absoluteUrl(`/food/${list.slug}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: list.title,
    description: describe(list.title),
    url,
    numberOfItems: items.length,
    itemListOrder: "https://schema.org/ItemListOrderAscending",
    itemListElement: items.map((item) => ({
      "@type": "ListItem",
      position: item.rank,
      item: {
        "@type": "FoodEstablishment",
        name: item.place.name,
        address: item.place.address,
        description: item.knownFor,
      },
    })),
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <header className="border-b border-rule pb-5">
        {/* The link is 44px tall for thumbs; the negative margins keep the
            kicker where the Sports pages put theirs, and `relative` keeps
            the whole link above the heading it overlaps. */}
        <p className="-mt-3.5 font-sans text-xs font-bold uppercase tracking-widest text-crimson">
          <Link
            href="/food"
            className="relative inline-flex min-h-11 items-center hover:text-crimson-bright"
          >
            Food · Best of Jackson
          </Link>
        </p>
        <h1 className="-mt-2.5 font-serif text-4xl font-black sm:text-5xl">
          {list.title}
        </h1>
        <p className="mt-2 max-w-2xl font-sans text-lg text-muted">
          {list.note ?? STARTER_NOTE}
        </p>
        <TriedProgress spotIds={items.map((i) => i.place.id)} />
        <noscript>
          <p className="mt-3 font-sans text-sm text-muted">{NO_JS_NOTE}</p>
        </noscript>
      </header>

      <div className="mt-6 max-w-3xl">
        <AreaFilter
          areas={getListAreas(list)}
          items={items.map((item) => ({
            id: item.place.id,
            area: item.place.area,
            node: <Entry item={item} />,
          }))}
        />

        <nav aria-label="Other lists" className="mt-8">
          <p className="font-sans text-xs font-bold uppercase tracking-widest text-muted">
            More lists
          </p>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {getLists()
              .filter((l) => l.slug !== list.slug)
              .map((l) => (
                <li key={l.slug}>
                  <Link
                    href={`/food/${l.slug}`}
                    className="inline-flex min-h-11 items-center font-sans text-sm font-bold text-crimson hover:text-crimson-bright"
                  >
                    {l.title} →
                  </Link>
                </li>
              ))}
          </ul>
        </nav>

        <p className="mt-4 border-t border-rule pt-5 font-sans text-sm text-muted">
          Know a place that belongs on this list?{" "}
          <a
            href={`mailto:${site.email}?subject=${encodeURIComponent("Food suggestion")}`}
            className="font-semibold text-crimson hover:text-crimson-bright"
          >
            Suggest a spot.
          </a>
        </p>
      </div>
    </div>
  );
}
