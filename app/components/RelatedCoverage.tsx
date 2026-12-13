import Link from "next/link";
import { getAllPosts, isBrief, formatDate } from "@/lib/posts";
import { RELATED_LIMIT, selectRelatedForTopic, type RelatedTopic } from "@/lib/related";

// "Related coverage" block for the service pages: up to four recent stories
// that match the page's topic. Renders nothing when no story matches.
export default function RelatedCoverage({
  topic,
  headingClassName,
  exclude = [],
}: {
  topic: RelatedTopic;
  headingClassName: string;
  // Slugs the page already lists in another block, so no story shows twice.
  exclude?: readonly string[];
}) {
  const posts = selectRelatedForTopic(
    getAllPosts().filter((p) => !isBrief(p)),
    topic,
    RELATED_LIMIT,
    exclude,
  );
  if (posts.length === 0) return null;
  return (
    <section className="mt-14" aria-labelledby={`related-${topic}`}>
      <h2 id={`related-${topic}`} className={headingClassName}>Related coverage</h2>
      <ul className="grid gap-3 sm:grid-cols-2">
        {posts.map((p) => (
          <li key={p.slug} className="border border-rule bg-paper p-4">
            <Link
              href={`/article/${p.slug}`}
              className="font-serif text-base font-bold hover:text-crimson"
            >
              {p.title}
            </Link>
            <p className="mt-1 font-sans text-xs text-muted">
              {formatDate(p.date)}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
