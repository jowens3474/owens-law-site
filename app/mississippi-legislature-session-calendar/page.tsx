import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/lib/site";
import { absoluteUrl } from "@/lib/markdown";
import {
  LEGISLATURE,
  LEGISLATURE_PATH,
  NOT_FOUND,
  conveningEvent,
  deadlineView,
  formatConvening,
  formatTime,
  meetingsByDay,
  notPosted,
} from "@/lib/mississippi-legislature";
import { formatDay } from "@/lib/central-time";
import { lastModified } from "@/lib/last-modified";
import MoreGuides from "@/app/components/MoreGuides";
import NewsletterSignup from "@/app/components/NewsletterSignup";

const {
  year,
  lastChecked,
  senateConvenes,
  houseConvenes,
  endDate,
  billStatusUrl,
  previousBillStatus,
  capitol,
  printed,
  houseNote,
  sources,
  phones,
  meetings,
  deadlines,
} = LEGISLATURE;

const TITLE = `Mississippi Legislature ${year} Session Calendar`;
const DEK = `When the Mississippi Senate convenes in ${year} for the legislative session, the first committee meetings, how to watch and who to call. Bill deadlines are added when the Legislature posts them.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DEK,
  alternates: { canonical: LEGISLATURE_PATH },
  openGraph: {
    type: "website",
    title: `${TITLE} | ${site.name}`,
    description: DEK,
    url: absoluteUrl(LEGISLATURE_PATH),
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

const BODY = "space-y-4 font-sans text-base leading-relaxed";

export default function LegislatureSessionCalendarPage() {
  const checked = formatDay(lastChecked, { weekday: false });
  const deadline = deadlineView(deadlines);
  const missing = notPosted(LEGISLATURE);

  const facts = [
    {
      label: "Senate convenes",
      value: `${formatConvening(senateConvenes)}, per the Senate schedule`,
    },
    {
      label: "House convening time",
      value: houseConvenes ? formatConvening(houseConvenes) : NOT_FOUND,
    },
    { label: "Bill deadlines", value: deadline.summary },
    { label: "Where", value: `State Capitol, ${capitol.street}, ${capitol.city}` },
    ...(endDate ? [{ label: "Session ends", value: formatDay(endDate) }] : []),
  ];

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebPage",
      name: TITLE,
      description: DEK,
      url: absoluteUrl(LEGISLATURE_PATH),
      dateModified: lastModified({ checked: lastChecked, updated: LEGISLATURE.updated }),
      isPartOf: { "@id": absoluteUrl("/#org") },
    },
    conveningEvent(LEGISLATURE, absoluteUrl(LEGISLATURE_PATH)),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <header className="border-b border-rule pb-8">
        <p className="font-sans text-xs font-bold uppercase tracking-[0.3em] text-crimson">
          Mississippi Guide · Legislature
        </p>
        <h1 className="mt-3 font-serif text-5xl font-black leading-[1.02] sm:text-6xl">{TITLE}</h1>
        <p className="mt-4 max-w-3xl font-sans text-xl leading-relaxed text-muted">
          This page shows when the Mississippi Senate convenes in {year}, the first committee
          meetings, how to watch and who to call. Last checked {checked}.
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

      <section className="mt-12" id="meetings">
        <h2 className={H2}>First Meetings</h2>
        <div className={`mb-6 max-w-3xl ${BODY}`}>
          <p>
            Committee schedules change. Check the{" "}
            <a href={sources.senateSchedule} className={LINK}>
              Senate schedule
            </a>{" "}
            (printed as of {printed.Senate}) and the{" "}
            <a href={sources.houseSchedule} className={LINK}>
              House schedule
            </a>{" "}
            (printed as of {printed.House}) before you go.
          </p>
          {houseNote && <p>{houseNote}</p>}
        </div>
        <div className="divide-y divide-rule border-y border-ink">
          {meetingsByDay(meetings).map((day) => (
            <div key={day.date} className="py-4 md:grid md:grid-cols-[12rem_1fr] md:gap-4">
              <h3 className="font-serif text-lg font-bold">
                {formatDay(day.date, { year: false })}
              </h3>
              <ul className="mt-2 space-y-3 font-sans text-base leading-relaxed md:mt-0">
                {day.meetings.map((m) => (
                  <li key={`${m.chamber} ${m.start} ${m.room}`}>
                    <strong>
                      {formatTime(m.start)}
                      {m.end ? ` to ${formatTime(m.end)}` : ""}
                    </strong>
                    , {m.chamber} {m.committee}, Room {m.room}
                    {m.subject && <span className="block text-sm text-muted">{m.subject}</span>}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14" id="deadlines">
        <h2 className={H2}>Bill Deadlines</h2>
        {deadline.posted ? (
          <ul className="list-disc space-y-2 pl-6 font-sans text-base leading-relaxed">
            {deadline.items.map((d) => (
              <li key={d.key}>
                <strong>{d.day}</strong> ({d.chamber}): {d.description}
              </li>
            ))}
          </ul>
        ) : (
          <p className="max-w-3xl font-sans text-base leading-relaxed">{deadline.text}</p>
        )}
      </section>

      <section className="mt-14 grid gap-10 md:grid-cols-2">
        <div id="watch">
          <h2 className={H2}>How to Watch</h2>
          <div className={BODY}>
            <p>
              The{" "}
              <a href={sources.houseWebcast} className={LINK}>
                House webcast page
              </a>{" "}
              and the{" "}
              <a href={sources.senateWebcast} className={LINK}>
                Senate webcast page
              </a>{" "}
              both point to the Legislature’s{" "}
              <a href={sources.youtube} className={LINK}>
                YouTube channel
              </a>
              . The{" "}
              <a href={sources.site} className={LINK}>
                Legislature’s site
              </a>{" "}
              says webcasts run “when the Legislature is in Session.”
            </p>
            <p>
              It lists Senate committee livestreams in Rooms 210, 216 and 409. It lists House
              committee livestreams in Room 113 and the House Chamber.
            </p>
          </div>
        </div>
        <div id="bills">
          <h2 className={H2}>Track a Bill</h2>
          <div className={BODY}>
            <p>
              The Legislature’s{" "}
              <a href={sources.billStatus} className={LINK}>
                Bill Status link
              </a>{" "}
              goes to billstatus.lbo.ms.gov. For last session, see the{" "}
              <a href={previousBillStatus.url} className={LINK}>
                {previousBillStatus.year} bill status menu
              </a>
              .
            </p>
            <p>
              {billStatusUrl ? (
                <a href={billStatusUrl} className={LINK}>
                  The {year} bill status menu
                </a>
              ) : (
                `We did not find a ${year} bill status menu on the pages we read as of ${checked}.`
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="mt-14 grid gap-10 md:grid-cols-2">
        <div id="phones">
          <h2 className={H2}>Who to Call</h2>
          <ul className="divide-y divide-rule border-y border-ink font-sans text-base">
            {phones.map((p) => (
              <li key={p.tel} className="py-3">
                <span className="font-bold">{p.label}:</span>{" "}
                <a href={`tel:${p.tel}`} className={`whitespace-nowrap ${LINK}`}>
                  {p.display}
                </a>
                {p.note && <span className="block text-sm text-muted">{p.note}</span>}
              </li>
            ))}
          </ul>
          <div className={`mt-4 ${BODY}`}>
            <p>
              The Legislature’s{" "}
              <a href={sources.contact} className={LINK}>
                contact page
              </a>{" "}
              lists the docket rooms for “questions concerning legislation or the status of any
              measure”.
            </p>
            <p>The Legislature’s site names Lt. Gov. Delbert Hosemann and Speaker Jason White.</p>
          </div>
        </div>
        {missing.length > 0 && (
          <div id="not-posted">
            <h2 className={H2}>What We Did Not Find</h2>
            <p className="mb-3 font-sans text-base leading-relaxed">
              As of {checked}, we did not find these on the Legislature pages we read:
            </p>
            <ul className="list-disc space-y-2 pl-6 font-sans text-base leading-relaxed">
              {missing.map((m) => (
                <li key={m}>{m}</li>
              ))}
            </ul>
          </div>
        )}
      </section>

      <section className="mt-14">
        <h2 className={H2}>Sources</h2>
        <ul className="list-disc space-y-2 pl-6 font-sans text-base leading-relaxed">
          <li>
            <a href={sources.senateSchedule} className={LINK}>
              Mississippi Legislature: Senate committee schedule
            </a>
            , printed as of {printed.Senate}
          </li>
          <li>
            <a href={sources.houseSchedule} className={LINK}>
              Mississippi Legislature: House committee schedule
            </a>
            , printed as of {printed.House}
          </li>
          <li>
            <a href={sources.site} className={LINK}>
              Mississippi Legislature: home page
            </a>
          </li>
          <li>
            <a href={sources.calendars} className={LINK}>
              Mississippi Legislature: calendars and schedules
            </a>
            , with links to the House Calendar, House Schedule, Senate Calendar, Senate Schedule
            and Senate Committee Agenda
          </li>
          <li>
            <a href={sources.houseWebcast} className={LINK}>
              Mississippi Legislature: House webcast page
            </a>
          </li>
          <li>
            <a href={sources.senateWebcast} className={LINK}>
              Mississippi Legislature: Senate webcast page
            </a>
          </li>
          <li>
            <a href={sources.contact} className={LINK}>
              Mississippi Legislature: contact page
            </a>
          </li>
        </ul>
        <p className="mt-4 font-sans text-base leading-relaxed">
          We update this page as the Legislature posts deadlines, meetings and bill status pages.
        </p>
      </section>

      <section className="mt-14">
        <h2 className={H2}>From the Wire: New Laws</h2>
        <p className="font-sans text-base leading-relaxed">
          <Link href="/laws" className={`font-bold ${LINK}`}>
            What Passed
          </Link>{" "}
          explains new laws in plain words.
        </p>
      </section>

      <div className="mt-14">
        <NewsletterSignup
          variant="block"
          placement="svc_legislature"
          heading="Get Legislature and city news in your inbox."
          blurb="Free. No spam. Unsubscribe in one click."
        />
      </div>

      <MoreGuides current={LEGISLATURE_PATH} headingClassName={H2} />

      <p className="mt-12 max-w-3xl border-t border-rule pt-6 font-sans text-sm leading-relaxed text-muted">
        Reporting note: The meeting times, phone numbers and links are from the Mississippi
        Legislature’s websites, last checked {checked}. The Wire did not ask the Legislature to
        comment for this page. If the Legislature’s pages and this one differ, the Legislature is
        right.
      </p>
    </div>
  );
}
