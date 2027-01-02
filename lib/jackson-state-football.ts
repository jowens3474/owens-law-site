// Facts for /jackson-state-football-schedule. Everything here is from Jackson
// State's official athletics site. When JSU announces a kickoff time, TV or a
// result, set it on the game below and move both lastChecked and updated
// forward. The game rows and structured data follow from this file. These are
// edited by hand: the text about JSU's release and the three stadium dates and
// "All games are on Saturdays" on the page, and the "2027" link labels in the
// footer, sports pages, article box and lib/guides.ts. A new season is a new
// FootballSeason with JSU_FOOTBALL pointed at it, plus those edits.

// The .ts ending lets node --test load this file; tsconfig does not allow it.
// @ts-expect-error TS5097
import { isJsuPost, type JsuPostLike } from "./jackson-state.ts";

export const JSU_FOOTBALL_PATH = "/jackson-state-football-schedule";

export interface FootballGame {
  date: string; // yyyy-mm-dd
  opponent: string;
  // As JSU lists it. A neutral-site game is listed "vs".
  site: "home" | "away" | "neutral";
  city: string; // as JSU writes it, e.g. "Baton Rouge, La."
  venue?: string; // only where JSU names one
  eventName?: string;
  conference: boolean;
  kickoff: string | null; // null = TBA; otherwise e.g. "6 p.m."
  tv: string | null; // null = not announced
  result: { us: number; them: number } | null; // null until played
  note: string; // empty when there is nothing to add
}

export interface FootballSeason {
  season: number;
  // The day these facts were last compared with JSU's pages.
  lastChecked: string;
  // ISO date this page's content last changed; move it forward whenever the
  // page's facts or text change. Feeds the machine-readable last-modified date.
  updated: string;
  sources: {
    schedule: string;
    release: string;
    lastSeason: string;
    ticketCentral: string;
  };
  lastSeason: { season: number; overall: string; conference: string };
  tickets: {
    url: string;
    phones: { display: string; tel: string }[];
    hours: string;
  };
  games: FootballGame[];
}

const VET = "Mississippi Veterans Memorial Stadium";
const HOME = "Jackson, Miss.";

// Fields every game starts with, until JSU announces them.
const OPEN = { kickoff: null, tv: null, result: null, note: "" };

export const JSU_FOOTBALL: FootballSeason = {
  season: 2027,
  lastChecked: "2027-01-02",
  updated: "2027-01-02",
  sources: {
    schedule: "https://gojsutigers.com/sports/football/schedule/2027",
    release:
      "https://gojsutigers.com/news/2027/1/1/football-jackson-state-releases-full-2027-football-schedule.aspx",
    lastSeason: "https://gojsutigers.com/sports/football/schedule/2026",
    ticketCentral: "https://gojsutigers.com/sports/2025/1/24/ticket-central-2025.aspx",
  },
  lastSeason: { season: 2026, overall: "8-3", conference: "5-3" },
  tickets: {
    url: "https://gojsutigers.myimpacttickets.com/football",
    phones: [
      { display: "(601) 979-0845", tel: "+16019790845" },
      { display: "(601) 354-6021", tel: "+16013546021" },
    ],
    hours: "Monday to Friday, 9 a.m. to 4 p.m.",
  },
  games: [
    { ...OPEN, date: "2027-08-28", opponent: "Tennessee State", site: "home", city: HOME, venue: VET, eventName: "Hope Credit Union Classic", conference: false },
    { ...OPEN, date: "2027-09-11", opponent: "Southern", site: "away", city: "Baton Rouge, La.", conference: false },
    { ...OPEN, date: "2027-09-18", opponent: "Tuskegee", site: "home", city: HOME, venue: VET, eventName: "W.C. Gorden Classic", conference: false, note: "JSU’s release calls this the final non-conference game." },
    { ...OPEN, date: "2027-09-25", opponent: "Mississippi Valley State", site: "away", city: "Itta Bena, Miss.", conference: true, note: "JSU’s release says this game opens conference play." },
    { ...OPEN, date: "2027-10-02", opponent: "Alabama State", site: "home", city: HOME, eventName: "Homecoming", conference: true },
    { ...OPEN, date: "2027-10-09", opponent: "Alabama A&M", site: "neutral", city: "Mobile, Ala.", eventName: "Gulf Coast Challenge", conference: true },
    { ...OPEN, date: "2027-10-16", opponent: "Florida A&M", site: "away", city: "Tallahassee, Fla.", conference: true },
    { ...OPEN, date: "2027-10-30", opponent: "Grambling State", site: "home", city: HOME, venue: VET, conference: true },
    { ...OPEN, date: "2027-11-06", opponent: "Prairie View A&M", site: "away", city: "Prairie View, Texas", conference: true },
    { ...OPEN, date: "2027-11-13", opponent: "Bethune-Cookman", site: "home", city: HOME, conference: true },
    { ...OPEN, date: "2027-11-20", opponent: "Alcorn State", site: "home", city: HOME, conference: true },
  ],
};

// "vs" for home and neutral-site games, "at" on the road.
export function versus(g: FootballGame): "vs" | "at" {
  return g.site === "away" ? "at" : "vs";
}

// "W 31-14", our score first; "Not played" until there is a result.
export function formatResult(result: FootballGame["result"]): string {
  if (!result) return "Not played";
  const { us, them } = result;
  const mark = us > them ? "W" : us < them ? "L" : "T";
  return `${mark} ${us}-${them}`;
}

// Wins and losses from the results entered so far, as "0-0".
export function seasonRecord(games: FootballGame[]): string {
  const played = games.flatMap((g) => (g.result ? [g.result] : []));
  const wins = played.filter((r) => r.us > r.them).length;
  const losses = played.filter((r) => r.us < r.them).length;
  return `${wins}-${losses}`;
}

// One plain sentence on how much of the kickoff and TV news is out.
export function announcementStatus(games: FootballGame[]): string {
  if (games.every((g) => !g.kickoff && !g.tv)) {
    return "Kickoff times and TV are not announced yet.";
  }
  if (games.some((g) => !g.kickoff || !g.tv)) {
    return "Some kickoff times or TV listings are not announced yet.";
  }
  return "Kickoff times and TV are listed below.";
}

// What is still missing, one line each. Empty once everything is announced.
export function unannounced(games: FootballGame[]): string[] {
  const total = games.length;
  const count = (n: number) => (n === total ? `all ${total} games` : `${n} of ${total} games`);
  const noTime = games.filter((g) => !g.kickoff).length;
  const noTv = games.filter((g) => !g.tv).length;
  return [
    ...(noTime > 0 ? [`Kickoff times for ${count(noTime)}.`] : []),
    ...(noTv > 0 ? [`TV or streaming for ${count(noTv)}.`] : []),
  ];
}

// A Jackson State story about football, which gets a link to the schedule.
// Reads the same fields as isJsuPost: titles, slug and tags, not the body.
export function isJsuFootballPost(p: JsuPostLike): boolean {
  if (!isJsuPost(p)) return false;
  const text = [p.title, p.seoTitle ?? "", p.slug, ...(p.tags ?? [])]
    .join(" ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ");
  return /\b(football|quarterback|t ?c taylor|(offensive|defensive) coordinator)\b/.test(text);
}

const STATE_CODES: Record<string, string> = {
  "Miss.": "MS",
  "La.": "LA",
  "Ala.": "AL",
  "Fla.": "FL",
  Texas: "TX",
};

// One schema.org SportsEvent per game. startDate is the date alone, which stays
// valid after a kickoff time is set. No offers or prices.
export function sportsEvents(season: FootballSeason, pageUrl: string) {
  const team = (name: string) => ({ "@type": "SportsTeam", name });
  return season.games.map((g) => {
    const [locality, state] = g.city.split(", ");
    const us = team("Jackson State");
    const them = team(g.opponent);
    // A neutral-site game has no home team here, only two competitors. JSU
    // lists it "vs", so Jackson State is named first.
    const sides =
      g.site === "home"
        ? { homeTeam: us, awayTeam: them }
        : g.site === "away"
          ? { homeTeam: them, awayTeam: us }
          : { competitor: [us, them] };
    return {
      "@context": "https://schema.org",
      "@type": "SportsEvent",
      name: `Jackson State ${versus(g)}${g.site === "away" ? "" : "."} ${g.opponent}${
        g.eventName ? ` (${g.eventName})` : ""
      }`,
      sport: "American Football",
      startDate: g.date,
      eventStatus: "https://schema.org/EventScheduled",
      location: {
        "@type": "Place",
        ...(g.venue ? { name: g.venue } : {}),
        address: {
          "@type": "PostalAddress",
          addressLocality: locality,
          addressRegion: STATE_CODES[state],
          addressCountry: "US",
        },
      },
      ...sides,
      url: pageUrl,
    };
  });
}
