import Link from "next/link";
import { getPostsByCategorySlug, isBrief } from "@/lib/posts";
import { absoluteUrl } from "@/lib/markdown";
import { PAGE_SIZE, paginate } from "@/lib/paginate";
import { site } from "@/lib/site";
import ArticleCard from "./ArticleCard";

// Posts for a section with Morning Briefs removed, plus the newest brief.
export function sectionData(slug: string) {
  const all = getPostsByCategorySlug(slug);
  return {
    posts: all.filter((p) => !isBrief(p)),
    latestBrief: all.find(isBrief),
  };
}

export function sectionPath(slug: string, page: number): string {
  return page <= 1 ? `/category/${slug}` : `/category/${slug}/page/${page}`;
}

export default function SectionList({
  slug,
  name,
  blurb,
  page,
}: {
  slug: string;
  name: string;
  blurb: string;
  page: number;
}) {
  const { posts, latestBrief } = sectionData(slug);
  const { items, pageCount } = paginate(posts, page);
  const url = absoluteUrl(sectionPath(slug, page));

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: page > 1 ? `${name}, page ${page}` : name,
    description: blurb,
    url,
    isPartOf: { "@type": "WebSite", name: site.name, url: site.url },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: items.map((p, i) => ({
        "@type": "ListItem",
        position: (page - 1) * PAGE_SIZE + i + 1,
        url: absoluteUrl(`/article/${p.slug}`),
        name: p.title,
      })),
    },
  };

  const linkClass =
    "font-sans text-sm font-bold uppercase tracking-wider text-crimson hover:underline";

  return (
    <div>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      {latestBrief && (
        <p className="pb-3 font-sans text-sm">
          <Link
            href={`/article/${latestBrief.slug}`}
            className="font-bold text-crimson hover:underline"
          >
            Latest Morning Brief
          </Link>
        </p>
      )}
      {items.length === 0 ? (
        <p className="py-12 text-muted">
          No stories in this section yet. Check back soon.
        </p>
      ) : (
        <div>
          {items.map((post) => (
            <ArticleCard key={post.slug} post={post} variant="row" showDate />
          ))}
        </div>
      )}
      {pageCount > 1 && (
        <nav
          aria-label={`${name} pages`}
          className="mt-6 flex items-center justify-between border-t border-rule pt-4"
        >
          {page > 1 ? (
            <Link
              href={sectionPath(slug, page - 1)}
              rel="prev"
              className={linkClass}
            >
              &lt; Newer
            </Link>
          ) : (
            <span aria-hidden="true" />
          )}
          <span className="font-sans text-sm text-muted">
            Page {page} of {pageCount}
          </span>
          {page < pageCount ? (
            <Link
              href={sectionPath(slug, page + 1)}
              rel="next"
              className={linkClass}
            >
              Older &gt;
            </Link>
          ) : (
            <span aria-hidden="true" />
          )}
        </nav>
      )}
    </div>
  );
}
