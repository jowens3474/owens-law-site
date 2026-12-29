import Link from "next/link";
import { GUIDES } from "@/lib/guides";

const FEATURED_COUNT = 6;

// Homepage block: the first six standing guides as cards, then a link to
// the full /guides index.
export default function GuidesBlock() {
  const guides = GUIDES.slice(0, FEATURED_COUNT);
  if (guides.length === 0) return null;
  return (
    <section>
      <h2 className="mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
        Jackson guides
      </h2>
      <ul className="grid gap-4 sm:grid-cols-2 md:grid-cols-3">
        {guides.map((g) => (
          <li key={g.href} className="border border-rule bg-paper p-4">
            <Link
              href={g.href}
              className="headline-link font-serif text-lg font-bold leading-tight"
            >
              {g.label}
            </Link>
            <p className="mt-2 font-sans text-sm leading-snug text-muted">
              {g.summary}
            </p>
          </li>
        ))}
      </ul>
      <Link
        href="/guides"
        className="mt-3 inline-flex min-h-11 items-center font-sans text-xs font-bold uppercase tracking-wide text-crimson hover:text-crimson-bright"
      >
        All guides →
      </Link>
    </section>
  );
}
