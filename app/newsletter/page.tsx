import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts, formatDate } from "@/lib/posts";
import { pickNewestBrief, briefHeadline } from "@/lib/newest-brief";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import NewsletterSignup from "@/app/components/NewsletterSignup";

// The sample brief changes as new briefs publish, so refresh hourly; deploys rebuild it sooner.
export const revalidate = 3600;

const PATH = "/newsletter";
const TITLE = "The Morning Dispatch: Free Jackson News by Email";
const DEK =
  "The Morning Dispatch is a free email from The Jackson Wire. It collects the stories we publish each day, from City Hall and the Legislature to sports, and arrives on days we publish.";

export const metadata: Metadata = {
  title: TITLE,
  description: DEK,
  alternates: { canonical: PATH },
  openGraph: {
    type: "website",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
    url: absoluteUrl(PATH),
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
  },
};

const H2 =
  "mb-4 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink";

const COVERS = [
  "The Morning Brief",
  "City Hall and county decisions: money, contracts and votes",
  "What the Mississippi Legislature passed, explained",
  "Sports",
];

export default function NewsletterPage() {
  const brief = pickNewestBrief(getAllPosts());

  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <header>
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
          The Morning Dispatch
        </p>
        <h1 className="mt-2 font-serif text-3xl font-bold leading-tight text-ink sm:text-4xl">
          Jackson news in your inbox
        </h1>
        <p className="mt-4 font-sans text-base leading-relaxed text-ink">
          The Morning Dispatch is The Jackson Wire&apos;s free email. It
          arrives on days we publish and does not send on days with no new
          stories.
        </p>
      </header>

      <section aria-labelledby="covers-heading" className="mt-8">
        <h2 id="covers-heading" className={H2}>
          What it covers
        </h2>
        <p className="mb-3 font-sans text-base leading-relaxed text-ink">
          The stories we publish each day, collected in one email:
        </p>
        <ul className="list-disc space-y-2 pl-5 font-sans text-base leading-relaxed text-ink">
          {COVERS.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="signup-heading" className="mt-8">
        <h2 id="signup-heading" className="sr-only">
          Sign up
        </h2>
        <NewsletterSignup
          variant="block"
          placement="newsletter_page"
          heading="Get The Morning Dispatch free."
          blurb="Free, and it arrives on days we publish. Unsubscribe in one click."
          successMessage="You're in. The next edition arrives on the next day we publish."
        />
      </section>

      {brief && (
        <section aria-labelledby="sample-heading" className="mt-10">
          <h2 id="sample-heading" className={H2}>
            A recent Morning Brief
          </h2>
          <article>
            <p className="font-sans text-xs font-bold uppercase tracking-widest text-muted">
              <time dateTime={brief.date}>{formatDate(brief.date)}</time>
            </p>
            <h3 className="mt-1 font-serif text-xl font-bold leading-tight text-ink">
              {briefHeadline(brief.title)}
            </h3>
            <p className="mt-2 font-sans text-sm leading-relaxed text-muted">
              {brief.dek}
            </p>
            <p className="mt-3 font-sans text-sm font-bold">
              <Link
                href={`/article/${brief.slug}`}
                className="text-crimson hover:underline"
              >
                Read this brief
              </Link>
            </p>
          </article>
        </section>
      )}
    </div>
  );
}
