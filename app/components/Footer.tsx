import Link from "next/link";
import { categories, site } from "@/lib/site";
import { getAllRulings } from "@/lib/rulings";
import { GUIDES, FOOTER_GUIDE_COUNT } from "@/lib/guides";
import Wordmark from "./Wordmark";

export default function Footer() {
  // The court rulings link waits for the first published ruling.
  const hasRulings = getAllRulings().length > 0;
  return (
    <footer className="mt-16 border-t-4 border-double border-ink bg-newsprint">
      <div className="mx-auto max-w-6xl px-4 py-10">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <p className="font-serif text-2xl font-bold">
              <Wordmark />
            </p>
            <p className="mt-2 font-sans text-sm text-muted">
              {site.description}
            </p>
            <p className="mt-4 border-l-2 border-crimson pl-3 font-sans text-sm leading-relaxed text-ink">
              {site.mission}{" "}
              <Link
                href="/about#mission"
                className="whitespace-nowrap font-semibold text-crimson hover:text-crimson-bright"
              >
                Our mission →
              </Link>
            </p>
            <a
              href={`mailto:${site.email}`}
              className="mt-3 inline-block font-sans text-sm font-semibold text-crimson hover:text-crimson-bright"
            >
              {site.email}
            </a>
            <a
              href={site.facebook}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1.5 block w-fit font-sans text-sm font-semibold text-crimson hover:text-crimson-bright"
            >
              Follow us on Facebook
            </a>
          </div>

          <nav aria-label="Footer sections">
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-muted">
              Sections
            </p>
            <ul className="mt-3 space-y-1.5">
              {categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/category/${c.slug}`}
                    className="font-sans text-sm hover:text-crimson"
                  >
                    {c.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/sports"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Sports
                </Link>
              </li>
              <li>
                <Link
                  href="/food"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Best of Jackson: Food
                </Link>
              </li>
              <li>
                <Link
                  href="/mississippi-senate-race"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Senate race 2026
                </Link>
              </li>
              <li>
                <Link
                  href="/pipeline"
                  className="font-sans text-sm hover:text-crimson"
                >
                  The Pipeline
                </Link>
              </li>
              <li>
                <Link
                  href="/economy/sales-tax"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Sales Tax Tracker
                </Link>
              </li>
              <li>
                <Link
                  href="/laws"
                  className="font-sans text-sm hover:text-crimson"
                >
                  What Passed: new laws
                </Link>
              </li>
              {hasRulings && (
                <li>
                  <Link
                    href="/rulings"
                    className="font-sans text-sm hover:text-crimson"
                  >
                    What the Courts Decided
                  </Link>
                </li>
              )}
              <li>
                <Link
                  href="/meetings"
                  className="font-sans text-sm hover:text-crimson"
                >
                  The Record
                </Link>
              </li>
              {GUIDES.slice(0, FOOTER_GUIDE_COUNT).map((g) => (
                <li key={g.href}>
                  <Link
                    href={g.href}
                    className="font-sans text-sm hover:text-crimson"
                  >
                    {g.footerLabel}
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  href="/guides"
                  className="font-sans text-sm hover:text-crimson"
                >
                  All Jackson Guides
                </Link>
              </li>
              <li>
                <Link
                  href="/pro"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Pipeline Pro
                </Link>
              </li>
              <li>
                <Link
                  href="/data-centers"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Data Centers
                </Link>
              </li>
              <li>
                <Link
                  href="/jackson-state"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Jackson State
                </Link>
              </li>
              <li>
                <Link
                  href="/jackson-state-football-schedule"
                  className="font-sans text-sm hover:text-crimson"
                >
                  JSU Football Schedule
                </Link>
              </li>
              <li>
                <Link
                  href="/explainers"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Explainers
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="font-sans text-sm hover:text-crimson"
                >
                  About
                </Link>
              </li>
              <li>
                <Link
                  href="/corruption-case"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Corruption Case Archive
                </Link>
              </li>
              <li>
                <Link
                  href="/corrections"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Corrections
                </Link>
              </li>
              <li>
                <Link
                  href="/methodology"
                  className="font-sans text-sm hover:text-crimson"
                >
                  Methodology
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        <div className="mt-10 border-t border-rule pt-5 font-sans text-xs text-muted">
          <p>
            © {new Date().getFullYear()} {site.owner}. {site.city}. Independent
            and reader-supported.
          </p>
          <p className="mt-2">
            This site uses cookies and Google Analytics to measure traffic and
            understand how readers use {site.name}. We don&apos;t sell your
            data.{" "}
            <Link href="/privacy" className="underline hover:text-crimson">
              Privacy
            </Link>
          </p>
        </div>
      </div>
    </footer>
  );
}
