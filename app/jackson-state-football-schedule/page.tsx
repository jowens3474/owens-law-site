import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts, formatDate } from "@/lib/posts";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import {
  JSU_FOOTBALL,
  JSU_FOOTBALL_PATH,
  announcementStatus,
  formatResult,
  isJsuFootballPost,
  seasonRecord,
  sportsEvents,
  unannounced,
  versus,
} from "@/lib/jackson-state-football";
import { JSU_PATH } from "@/lib/jackson-state";
import { formatDay } from "@/lib/central-time";
import { lastModified } from "@/lib/last-modified";
import MoreGuides from "@/app/components/MoreGuides";
import NewsletterSignup from "@/app/components/NewsletterSignup";

// Rebuilt on every deploy; the daily refresh picks up newly dated stories.
export const revalidate = 86400;

const { season, games, sources, tickets, lastSeason, lastChecked } = JSU_FOOTBALL;

const TITLE = `Jackson State Football Schedule ${season}`;
const DEK = `The Jackson State Tigers’ ${season} football schedule, as published by JSU athletics. ${announcementStatus(games)}`;

export const metadata: Metadata = {
  title: TITLE,
  description: `Jackson State Tigers ${season} football schedule: ${games.length} games with dates, opponents and sites. ${announcementStatus(games)}`,
  alternates: { canonical: JSU_FOOTBALL_PATH },
  openGraph: {
    type: "website",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
    url: absoluteUrl(JSU_FOOTBALL_PATH),
    siteName: site.name,
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
  },
};

const H2 =
  "mb-5 border-b border-ink pb-1 font-sans text-xs font-bold uppercase tracking-widest text-ink";

const LINK = "underline hover:text-crimson";

// On a phone each game is a block of labelled lines; from md up it is a table.
const CELL =
  "grid grid-cols-[6rem_1fr] gap-3 py-0.5 md:table-cell md:px-2 md:py-3 md:align-top";
const LABEL = "text-xs font-semibold uppercase tracking-wider text-muted md:hidden";

const COLUMNS = ["Date", "Opponent", "Location", "Event", "Time", "TV", "Result"];

export default function JacksonStateFootballSchedulePage() {
  const count = (s: string) => games.filter((g) => g.site === s).length;
  const homeGames = games.filter((g) => g.site === "home");
  const missing = unannounced(games);
  const coverage = getAllPosts().filter(isJsuFootballPost).slice(0, 5);

  const facts = [
    { label: "Games", value: String(games.length) },
    {
      label: "Sites",
      value: `${count("home")} home, ${count("away")} away, ${count("neutral")} neutral`,
    },
    { label: `${season} record`, value: seasonRecord(games) },
    { label: "Last checked", value: formatDay(lastChecked, { weekday: false }) },
  ];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: TITLE,
      description: DEK,
      url: absoluteUrl(JSU_FOOTBALL_PATH),
      dateModified: lastModified({ checked: lastChecked, updated: JSU_FOOTBALL.updated }),
      isPartOf: { "@id": absoluteUrl("/#org") },
    },
    ...sportsEvents(JSU_FOOTBALL, absoluteUrl(JSU_FOOTBALL_PATH)),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <header className="border-b border-rule pb-8">
        <p className="font-sans text-xs font-bold uppercase tracking-[0.3em] text-crimson">
          Sports Guide · Jackson State
        </p>
        <h1 className="mt-3 font-serif text-5xl font-black leading-[1.02] sm:text-6xl">{TITLE}</h1>
        <p className="mt-4 max-w-3xl font-sans text-xl leading-relaxed text-muted">
          {DEK} Last checked {formatDay(lastChecked, { weekday: false })}.
        </p>
      </header>

      <section className="glow-card mt-8 border border-rule p-6">
        <p className="font-sans text-xs font-bold uppercase tracking-widest text-crimson">
          At a glance
        </p>
        <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2 lg:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-xs font-semibold uppercase tracking-wider text-muted">
                {f.label}
              </dt>
              <dd className="mt-0.5 font-serif text-base font-bold">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="mt-12" id="schedule">
        <h2 className={H2}>{season} Schedule</h2>
        <p className="mb-4 font-sans text-sm text-muted">All games are on Saturdays.</p>
        <table className="block w-full border-y border-ink text-left font-sans text-sm md:table">
          <thead className="hidden md:table-header-group">
            <tr className="border-b border-ink">
              {COLUMNS.map((c) => (
                <th key={c} scope="col" className="px-2 py-2 text-xs uppercase tracking-wider">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="block divide-y divide-rule md:table-row-group">
            {games.map((g) => (
              <tr key={g.date} className="block py-3 md:table-row md:py-0">
                <td className={CELL}>
                  <span className={LABEL}>Date</span>
                  <span className="font-bold md:whitespace-nowrap">
                    {formatDay(g.date, { year: false, weekday: false })}
                  </span>
                </td>
                <td className={CELL}>
                  <span className={LABEL}>Opponent</span>
                  <span>
                    <span className="font-serif text-base font-bold">
                      {versus(g)} {g.opponent}
                    </span>
                    <span className="block text-xs text-muted">
                      {g.conference ? "SWAC game" : "Non-conference"}
                    </span>
                    {g.note && <span className="block text-xs text-muted">{g.note}</span>}
                  </span>
                </td>
                <td className={CELL}>
                  <span className={LABEL}>Location</span>
                  <span>
                    {g.city}
                    {g.site === "neutral" && " (neutral site)"}
                    {g.venue && <span className="block text-xs text-muted">{g.venue}</span>}
                  </span>
                </td>
                <td className={CELL}>
                  <span className={LABEL}>Event</span>
                  <span>{g.eventName ?? "None listed"}</span>
                </td>
                <td className={CELL}>
                  <span className={LABEL}>Time</span>
                  <span>{g.kickoff ?? "TBA"}</span>
                </td>
                <td className={CELL}>
                  <span className={LABEL}>TV</span>
                  <span>{g.tv ?? "Not announced"}</span>
                </td>
                <td className={CELL}>
                  <span className={LABEL}>Result</span>
                  <span>{formatResult(g.result)}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-4 font-sans text-base leading-relaxed">
          Jackson State went {lastSeason.overall} overall and {lastSeason.conference} in conference
          play in {lastSeason.season},{" "}
          <a href={sources.lastSeason} className={LINK}>
            JSU’s {lastSeason.season} schedule page
          </a>{" "}
          shows.
        </p>
      </section>

      <section className="mt-14 grid gap-10 md:grid-cols-2">
        <div>
          <h2 className={H2}>Home Games</h2>
          <ul className="list-disc space-y-2 pl-6 font-sans text-base leading-relaxed">
            {homeGames.map((g) => (
              <li key={g.date}>
                <strong>{formatDay(g.date, { year: false, weekday: false })}:</strong>{" "}
                {g.opponent}
                {g.eventName ? `, ${g.eventName}` : ""}
              </li>
            ))}
          </ul>
          <p className="mt-4 font-sans text-base leading-relaxed">
            JSU’s release names Veterans Memorial Stadium for the Aug. 28, Sept. 18 and Oct. 30
            games. For the other home games, JSU’s schedule page names only the city.
          </p>
        </div>
        <div className="space-y-10">
          <div id="tickets">
            <h2 className={H2}>Tickets</h2>
            <div className="space-y-4 font-sans text-base leading-relaxed">
              <p>
                JSU’s{" "}
                <a href={sources.ticketCentral} className={LINK}>
                  Ticket Central page
                </a>{" "}
                links to{" "}
                <a href={tickets.url} className={LINK}>
                  football tickets
                </a>
                . It lists the ticket office at{" "}
                {tickets.phones.map((p, i) => (
                  <span key={p.tel}>
                    {i > 0 ? " and " : ""}
                    <a href={`tel:${p.tel}`} className={`whitespace-nowrap font-bold ${LINK}`}>
                      {p.display}
                    </a>
                  </span>
                ))}
                , {tickets.hours}
              </p>
              <p>
                JSU’s{" "}
                <a href={sources.release} className={LINK}>
                  Jan. 1 release
                </a>{" "}
                says a season ticket reservation link went to 2026 season ticket holders. It says
                “tickets will go on sale at the turn of the calendar year.”
              </p>
            </div>
          </div>
          {missing.length > 0 && (
            <div>
              <h2 className={H2}>What Is Not Announced Yet</h2>
              <ul className="list-disc space-y-2 pl-6 font-sans text-base leading-relaxed">
                {missing.map((m) => (
                  <li key={m}>{m}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className="mt-14">
        <h2 className={H2}>Sources</h2>
        <ul className="list-disc space-y-2 pl-6 font-sans text-base leading-relaxed">
          <li>
            <a href={sources.schedule} className={LINK}>
              JSU athletics: {season} Football Schedule
            </a>
          </li>
          <li>
            <a href={sources.release} className={LINK}>
              JSU athletics: Jackson State releases full 2027 football schedule, Jan. 1, 2027
            </a>
          </li>
          <li>
            <a href={sources.lastSeason} className={LINK}>
              JSU athletics: {lastSeason.season} Football Schedule
            </a>
          </li>
          <li>
            <a href={sources.ticketCentral} className={LINK}>
              JSU athletics: Ticket Central
            </a>
          </li>
        </ul>
        <p className="mt-4 font-sans text-base leading-relaxed">
          We update this page as JSU announces times, TV and results.
        </p>
      </section>

      {coverage.length > 0 && (
        <section className="mt-14">
          <h2 className={H2}>From the Wire: Jackson State Football</h2>
          <ol className="divide-y divide-rule border-y border-ink">
            {coverage.map((p) => (
              <li key={p.slug} className="py-4">
                <Link
                  href={`/article/${p.slug}`}
                  className="grid grid-cols-[100px_1fr] gap-4 hover:text-crimson sm:grid-cols-[140px_1fr]"
                >
                  <span className="font-sans text-xs font-semibold uppercase tracking-wider text-muted">
                    {formatDate(p.date)}
                  </span>
                  <span className="font-serif text-lg font-bold leading-snug">{p.title}</span>
                </Link>
              </li>
            ))}
          </ol>
          <p className="mt-3 font-sans text-sm">
            <Link href={JSU_PATH} className="font-bold text-crimson hover:text-crimson-bright">
              All Jackson State University coverage
            </Link>
          </p>
        </section>
      )}

      <div className="mt-14">
        <NewsletterSignup
          variant="block"
          placement="svc_jsu_football"
          heading="Get Jackson State and city news in your inbox."
          blurb="Free. No spam. Unsubscribe in one click."
        />
      </div>

      <MoreGuides current={JSU_FOOTBALL_PATH} headingClassName={H2} />

      <p className="mt-12 max-w-3xl border-t border-rule pt-6 font-sans text-sm leading-relaxed text-muted">
        Reporting note: The schedule, ticket information and {lastSeason.season} record are from
        Jackson State’s athletics site, last checked{" "}
        {formatDay(lastChecked, { weekday: false })}. The Wire did not ask JSU to comment for this
        page. If JSU’s pages and this one differ, JSU is right.
      </p>
    </div>
  );
}
