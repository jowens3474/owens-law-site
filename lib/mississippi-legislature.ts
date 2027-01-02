// Facts for /mississippi-legislature-session-calendar. Everything here is from
// the Mississippi Legislature's own pages. When the Legislature posts a
// deadline, a meeting, the end date, a House convening time or the 2027 bill
// status pages, add it here and move both lastChecked and updated forward.
// Edit houseNote by hand when the House schedule changes. The text about
// webcasts, and the room lists in it, is on the page itself.

// The .ts ending lets node --test load this file; tsconfig does not allow it.
// @ts-expect-error TS5097
import { formatDay } from "./central-time.ts";

export const LEGISLATURE_PATH = "/mississippi-legislature-session-calendar";

export type Chamber = "House" | "Senate";

export interface CommitteeMeeting {
  date: string; // yyyy-mm-dd
  weekday: string; // as the schedule prints it
  chamber: Chamber;
  start: string; // 24-hour hh:mm, Central time
  end?: string; // only where the schedule gives one
  room: string;
  committee: string; // as the schedule writes it
  subject?: string;
}

export interface Deadline {
  date: string; // yyyy-mm-dd
  chamber: Chamber | "Both chambers";
  description: string;
}

export interface ConveningTime {
  date: string; // yyyy-mm-dd
  time: string; // 24-hour hh:mm, Central time
}

export interface LegislativeSession {
  year: number;
  // The day these facts were last compared with the Legislature's pages.
  lastChecked: string;
  // ISO date this page's content last changed; move it forward whenever the
  // page's facts or text change. Feeds the machine-readable last-modified date.
  updated: string;
  senateConvenes: ConveningTime;
  // null = not posted
  houseConvenes: ConveningTime | null;
  endDate: string | null;
  billStatusUrl: string | null; // this session's bill status menu
  previousBillStatus: { year: number; url: string };
  capitol: { name: string; street: string; city: string; region: string; zip: string };
  // The "printed as of" line on each committee schedule, in the Wire's style.
  printed: Record<Chamber, string>;
  houseNote: string; // empty when there is nothing to add
  sources: {
    senateSchedule: string;
    houseSchedule: string;
    site: string;
    calendars: string;
    contact: string;
    youtube: string;
    houseWebcast: string;
    senateWebcast: string;
    billStatus: string;
  };
  phones: { label: string; display: string; tel: string; note?: string }[];
  meetings: CommitteeMeeting[]; // in date and time order
  deadlines: Deadline[]; // in date order
}

const SENATE = "Senate" as const;
const HOUSE = "House" as const;
const TUE_5 = { date: "2027-01-05", weekday: "Tuesday" };
const WED_6 = { date: "2027-01-06", weekday: "Wednesday" };
const APPROPRIATIONS_06 = "Appropriations (06) Health, MH, HC Lic";
const APPROPRIATIONS_B = { chamber: HOUSE, room: "201-A", committee: "Appropriations B" };

export const LEGISLATURE: LegislativeSession = {
  year: 2027,
  lastChecked: "2027-01-02",
  updated: "2027-01-02",
  senateConvenes: { date: "2027-01-05", time: "12:00" },
  houseConvenes: null,
  endDate: null,
  billStatusUrl: null,
  previousBillStatus: {
    year: 2026,
    url: "https://billstatus.ls.state.ms.us/2026/pdf/mainmenu.htm",
  },
  capitol: {
    name: "Mississippi State Capitol",
    street: "400 High Street",
    city: "Jackson",
    region: "MS",
    zip: "39201",
  },
  printed: {
    Senate: "Dec. 22, 2026, at 2:47 p.m.",
    House: "Dec. 21, 2026, at 2:46 p.m.",
  },
  houseNote: "The House schedule printed Dec. 21, 2026, lists no House committee meetings for the week of Jan. 4.",
  sources: {
    senateSchedule: "https://billstatus.ls.state.ms.us/htms/s_sched.htm",
    houseSchedule: "https://billstatus.ls.state.ms.us/htms/h_sched.htm",
    site: "https://www.legislature.ms.gov/",
    calendars: "https://www.legislature.ms.gov/calendars-and-schedules/",
    contact: "https://www.legislature.ms.gov/contact/",
    youtube: "https://www.youtube.com/channel/UCaLmAgbQMuI7kLvDNV6LluA",
    houseWebcast: "https://www.legislature.ms.gov/webcastmenu/house-webcast/",
    senateWebcast: "https://www.legislature.ms.gov/webcastmenu/senate-webcast/",
    billStatus: "https://billstatus.lbo.ms.gov",
  },
  phones: [
    {
      label: "Capitol Switchboard",
      display: "(601) 359-3770",
      tel: "+16013593770",
      note: "During the regular session only.",
    },
    { label: "House Docket Room", display: "(601) 359-3360", tel: "+16013593360" },
    { label: "Senate Docket Room", display: "(601) 359-3229", tel: "+16013593229" },
    { label: "Legislative Reference Bureau", display: "(601) 359-3135", tel: "+16013593135" },
  ],
  meetings: [
    { ...TUE_5, chamber: SENATE, start: "13:00", end: "16:30", room: "216", committee: "Universities and Colleges" },
    { ...WED_6, chamber: SENATE, start: "08:30", room: "216", committee: APPROPRIATIONS_06, subject: "Budget hearings" },
    { ...WED_6, chamber: SENATE, start: "10:30", room: "216", committee: "Public Health and Welfare", subject: "Joint hearing on Rural Health Transformation Fund" },
    { ...WED_6, chamber: SENATE, start: "13:00", room: "210", committee: APPROPRIATIONS_06, subject: "Budget hearings" },
    { ...WED_6, chamber: SENATE, start: "13:00", end: "16:00", room: "216", committee: "Universities and Colleges" },
    { ...APPROPRIATIONS_B, date: "2027-01-12", weekday: "Tuesday", start: "09:00", subject: "Agency hearings" },
    { date: "2027-01-13", weekday: "Wednesday", chamber: HOUSE, start: "11:00", room: "204", committee: "Transportation", subject: "Hearing" },
    { ...APPROPRIATIONS_B, date: "2027-01-14", weekday: "Thursday", start: "10:30" },
    { ...APPROPRIATIONS_B, date: "2027-01-19", weekday: "Tuesday", start: "09:30" },
    { ...APPROPRIATIONS_B, date: "2027-01-21", weekday: "Thursday", start: "09:00" },
    { ...APPROPRIATIONS_B, date: "2027-01-21", weekday: "Thursday", start: "10:30" },
  ],
  deadlines: [],
};

// "8:30 a.m.", "1:00 p.m." or "noon" for a 24-hour "hh:mm".
export function formatTime(time: string): string {
  if (time === "12:00") return "noon";
  const [h, m] = time.split(":").map(Number);
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "a.m." : "p.m."}`;
}

// "Tuesday, Jan. 5, 2027, noon"
export function formatConvening(c: ConveningTime): string {
  return `${formatDay(c.date)}, ${formatTime(c.time)}`;
}

// Meetings grouped by day, keeping their order.
export function meetingsByDay(meetings: CommitteeMeeting[]) {
  const days: { date: string; meetings: CommitteeMeeting[] }[] = [];
  for (const m of meetings) {
    const last = days.at(-1);
    if (last?.date === m.date) last.meetings.push(m);
    else days.push({ date: m.date, meetings: [m] });
  }
  return days;
}

const CHECKED = formatDay(LEGISLATURE.lastChecked, { weekday: false });

export const NOT_FOUND = `Not found as of ${CHECKED}`;

export const NO_DEADLINES = `Not found. As of ${CHECKED}, we had found no ${LEGISLATURE.year} timetable for bill filing, committee or floor deadlines on the Legislature pages we read.`;

// What the deadlines section shows: the posted list, or the not-found text.
export function deadlineView(deadlines: Deadline[]) {
  if (deadlines.length === 0) {
    return { posted: false as const, summary: NOT_FOUND, text: NO_DEADLINES };
  }
  return {
    posted: true as const,
    summary: "Listed below",
    items: deadlines.map((d) => ({
      key: `${d.date} ${d.chamber} ${d.description}`,
      day: formatDay(d.date),
      chamber: d.chamber,
      description: d.description,
    })),
  };
}

// What is still missing, one line each. Empty once everything is posted.
export function notPosted(s: LegislativeSession): string[] {
  return [
    ...(s.deadlines.length === 0
      ? ["The deadline timetable for bill filing, committee and floor action."]
      : []),
    ...(s.endDate ? [] : ["The end date of the session."]),
    ...(s.houseConvenes ? [] : ["The House convening time."]),
    ...(s.billStatusUrl ? [] : [`The ${s.year} bill status pages.`]),
  ];
}

// One schema.org Event for the Senate convening. Committee meetings get none.
export function conveningEvent(s: LegislativeSession, pageUrl: string) {
  const { date, time } = s.senateConvenes;
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: `Mississippi Senate convenes, ${s.year} legislative session`,
    // Central Standard Time: the Legislature convenes in January.
    startDate: `${date}T${time}:00-06:00`,
    eventStatus: "https://schema.org/EventScheduled",
    location: {
      "@type": "Place",
      name: s.capitol.name,
      address: {
        "@type": "PostalAddress",
        streetAddress: s.capitol.street,
        addressLocality: s.capitol.city,
        addressRegion: s.capitol.region,
        postalCode: s.capitol.zip,
        addressCountry: "US",
      },
    },
    organizer: {
      "@type": "Organization",
      name: "Mississippi Legislature",
      url: s.sources.site,
    },
    url: pageUrl,
  };
}
