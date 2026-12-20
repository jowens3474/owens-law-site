import Image from "next/image";
import Link from "next/link";
import { getFromTheArchive, formatDate } from "@/lib/posts";
import { categories, site } from "@/lib/site";
import { pro } from "@/lib/pro";
import { GUIDES, SIDEBAR_GUIDE_COUNT } from "@/lib/guides";
import NewsletterSignup from "./NewsletterSignup";

const orderSubject = "STOKES Hat order";
const orderBody = `Hi —

I'd like to order [quantity] STOKES hat(s).

Name:
Shipping address:

Thanks!`;
const orderHref = `mailto:${site.email}?subject=${encodeURIComponent(
  orderSubject,
)}&body=${encodeURIComponent(orderBody)}`;

// The homepage shows its own guides block, so it hides the guides list here.
export default function Sidebar({ showGuides = true }: { showGuides?: boolean }) {
  const archive = getFromTheArchive(5);

  return (
    <aside className="space-y-8">
      <NewsletterSignup placement="sidebar" />

      <section className="border border-ink bg-paper p-5">
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
          Members
        </p>
        <h2 className="mt-1 font-serif text-xl font-bold">{pro.name}</h2>
        <p className="mt-2 font-sans text-sm leading-relaxed text-muted">
          {pro.tagline} A Monday briefing, same-day alerts, and a members-only
          desk for developers, brokers, lenders, and lawyers.
        </p>
        <Link
          href={pro.path}
          className="mt-3 inline-block bg-ink px-4 py-2 font-sans text-xs font-bold uppercase tracking-wide text-newsprint transition-colors hover:bg-crimson"
        >
          From ${pro.founding} a month →
        </Link>
      </section>

      {showGuides && (
      <section>
        <h2 className="border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          Jackson Guides
        </h2>
        <ul className="mt-1 divide-y divide-rule">
          {GUIDES.slice(0, SIDEBAR_GUIDE_COUNT).map((g) => (
            <li key={g.href} className="py-3">
              <Link
                href={g.href}
                className="font-serif font-semibold leading-snug hover:text-crimson"
              >
                {g.label}
              </Link>
            </li>
          ))}
        </ul>
        <Link
          href="/guides"
          className="mt-2 inline-block font-sans text-xs font-bold uppercase tracking-widest text-crimson hover:text-crimson-bright"
        >
          All guides →
        </Link>
      </section>
      )}

      {archive.length > 0 && (
        <section>
          <h2 className="border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
            From the Archive
          </h2>
          <p className="mt-2 font-sans text-xs text-muted">
            Older stories, resurfaced. A new set every day.
          </p>
          <ul className="mt-1 divide-y divide-rule">
            {archive.map((post) => (
              <li key={post.slug} className="py-3">
                <Link
                  href={`/article/${post.slug}`}
                  className="font-serif font-semibold leading-snug hover:text-crimson"
                >
                  {post.title}
                </Link>
                <p className="mt-1 font-sans text-[0.7rem] uppercase tracking-wider text-muted">
                  {formatDate(post.date)}
                </p>
              </li>
            ))}
          </ul>
          <Link
            href="/archive"
            className="mt-3 inline-block font-sans text-xs font-bold uppercase tracking-wide text-crimson hover:text-crimson-bright"
          >
            Every article →
          </Link>
        </section>
      )}

      <section>
        <h2 className="border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          Sections
        </h2>
        <ul className="mt-3 space-y-2">
          {categories.map((c) => (
            <li key={c.slug}>
              <Link
                href={`/category/${c.slug}`}
                className="flex items-baseline justify-between font-sans text-sm font-semibold uppercase tracking-wide text-ink hover:text-crimson"
              >
                {c.name}
                <span aria-hidden className="text-muted">
                  →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="border border-rule p-5">
        <h2 className="font-serif text-lg font-bold">Got a tip?</h2>
        <p className="mt-1 font-sans text-sm text-muted">
          Documents, leaks, or a story we&apos;re missing? We protect our
          sources.
        </p>
        <a
          href={`mailto:${site.email}`}
          className="mt-3 inline-block font-sans text-sm font-bold uppercase tracking-wide text-crimson hover:text-crimson-bright"
        >
          {site.email}
        </a>
      </section>

      <section className="glow-card border border-rule p-5">
        <h2 className="border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink">
          Shop
        </h2>
        <Image
          src="/stokes-hat.png"
          alt="Black structured baseball cap with white embroidered STOKES lettering."
          width={800}
          height={600}
          className="mt-4 h-auto w-full bg-white p-3"
        />
        <p className="mt-4 font-serif text-xl font-black">STOKES Hat</p>
        <p className="mt-1 font-sans text-sm text-muted">
          $25 · Black structured cap, white embroidery. One size, adjustable
          strap.
        </p>
        <p className="mt-2 font-sans text-xs text-muted">
          Flat $5 shipping (US only). All sales final.
        </p>
        <a
          href={orderHref}
          className="mt-4 inline-block bg-ink px-4 py-3 font-sans text-sm font-bold uppercase tracking-wide text-newsprint transition-colors hover:bg-crimson"
        >
          Order by email →
        </a>
      </section>
    </aside>
  );
}
