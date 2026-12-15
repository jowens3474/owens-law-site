// Pure helpers for the Google News window and Morning Brief identification.
// No imports, so node --test can load this file directly.

const NEWS_WINDOW_MS = 48 * 60 * 60 * 1000;

// True when the ISO timestamp parses and falls within the last 48 hours.
export function inNewsWindow(publishedIso: string, nowMs: number): boolean {
  const t = Date.parse(publishedIso);
  return Number.isFinite(t) && t >= nowMs - NEWS_WINDOW_MS;
}

// Morning Briefs are tagged "morning-brief".
export function hasBriefTag(p: { tags?: readonly string[] | null }): boolean {
  return (p.tags ?? []).includes("morning-brief");
}

// Chicago's UTC offset in minutes at a given instant (-300 in CDT, -360 in CST).
export function chicagoOffsetMinutes(ms: number): number {
  const name =
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      timeZoneName: "shortOffset",
    })
      .formatToParts(new Date(ms))
      .find((part) => part.type === "timeZoneName")?.value ?? "GMT-6";
  const m = name.match(/^GMT([+-])(\d{1,2})(?::(\d{2}))?$/);
  if (!m) return -360;
  const minutes = Number(m[2]) * 60 + Number(m[3] ?? 0);
  return m[1] === "-" ? -minutes : minutes;
}

type PublishedFields = { date: string; publishedAt?: string | null };

// When a story went live, for search engines: article structured data, Open
// Graph and the Google News sitemap. A story stamped with `publishedAt` gets
// that real time, but never earlier than the start of its `date` in Chicago,
// because a story written ahead of its date goes live at that midnight. A
// story without a stamp falls back to its plain date, which avoids implying a
// midnight UTC time that lands on the previous evening in Jackson. The RSS
// feed keeps its own date-only pubDate: the social poster reads that date.
export function publishedDateTime(p: PublishedFields): string {
  const stamped = p.publishedAt ? Date.parse(p.publishedAt) : NaN;
  if (Number.isNaN(stamped)) return p.date;
  // Midnight UTC on `date` is the previous evening in Chicago, before any 2 a.m.
  // daylight saving switch, so its offset is the one in force at local midnight.
  const utcMidnight = Date.parse(`${p.date}T00:00:00Z`);
  if (Number.isNaN(utcMidnight)) return new Date(stamped).toISOString();
  const dayStart = utcMidnight - chicagoOffsetMinutes(utcMidnight) * 60_000;
  return new Date(Math.max(stamped, dayStart)).toISOString();
}
