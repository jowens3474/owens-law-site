// Trash and waste contracts the Wire has reported on. Rendered by the
// "Trash and Waste Contracts" section of /trash-pickup. Every entry traces to
// published Wire articles (see `slugs`) so readers can check the sourcing.
// `evidence` holds the verbatim article sentences behind each entry; it is not
// shown on the page.
//
// To add a contract, append an entry to WASTE_CONTRACTS with its slugs and
// evidence sentences, then move WASTE_CHECKED. lib/waste-contracts.test.mjs
// fails when an evidence sentence no longer appears in its article. That is
// intended: when an article is corrected, update the entry at the same time.
//
// - `asOf` must equal the newest cited article's date.
// - Every slug needs at least one evidence sentence.
// - `government` must match an existing string exactly to group with it.
// - Move WASTE_CHECKED only after every entry has been rechecked.
// - The tests check evidence sentences, slugs, dates' format, URLs and dollar
//   figures. They do not check dates, votes or other figures against the
//   articles, so an editor must.
//
// No runtime imports here: node --test loads this file directly.

export type WasteStatus =
  | "in-effect"
  | "approved"
  | "awarded"
  | "proposed"
  | "out-for-bid"
  | "expired"
  | "disputed"
  | "last-reported";

export const WASTE_STATUS_LABEL: Record<WasteStatus, string> = {
  "in-effect": "In effect",
  approved: "Approved",
  awarded: "Awarded",
  proposed: "Proposed",
  "out-for-bid": "Out for bid",
  expired: "Expired",
  disputed: "In dispute",
  "last-reported": "Last reported",
};

export interface WasteContract {
  id: string;
  government: string; // "City of Jackson", "City of Ridgeland"
  contractor: string; // a company name, or "Not yet chosen"
  service: string;
  status: WasteStatus;
  asOf: string; // ISO date of the newest cited Wire article
  summary: string;
  dates: { date: string; label: string; vote?: string }[];
  money: { amount: string; measures: string }[];
  cost?: string; // what is known about the price when it is not reported or not disclosed
  note?: string;
  slugs: string[]; // published Wire articles that support the entry
  sources: { label: string; url: string }[]; // official sources those articles cite
  evidence: { slug: string; quote: string }[]; // verbatim sentences from lib/posts.ts; not rendered
}

// The day these entries were last compared with the articles.
export const WASTE_CHECKED = "2026-12-25";

const STOKES = "stokes-richards-disposal-garbage-workers-raises-jackson-pay-dec-15";
const DEC15 = "jackson-city-council-dec-15-meeting-highlights";
const DELTA = "ridgeland-delta-waste-solutions-garbage-contract-2027";
const BRIEF1216 = "morning-brief-2026-12-16";
const ECON = "jackson-landfill-reopening-10-dollars-a-ton-too-cheap-economics";

export const WASTE_CONTRACTS: WasteContract[] = [
  {
    id: "jackson-richards-disposal-collection",
    government: "City of Jackson",
    contractor: "Richard’s Disposal",
    service: "Garbage collection",
    status: "in-effect",
    asOf: "2026-12-18",
    summary:
      "Richard’s Disposal is Jackson’s garbage contractor. The City Council approved its six-year contract in 2024, the Clarion Ledger reported.",
    dates: [
      {
        date: "2024-03-19",
        label:
          "The City Council approved Richard’s six-year contract by a 4-3 vote, with Ward 3 Councilman Kenneth Stokes voting no, the Clarion Ledger reported.",
      },
      {
        date: "2026-12-15",
        label:
          "The council passed a claims docket that included two monthly payments to Richard’s for September and October trash pickup.",
        vote: "4-3",
      },
    ],
    money: [
      {
        amount: "$870,573",
        measures:
          "Each of two monthly payments, for September and October trash pickup, in the claims the council passed Dec. 15, 2026.",
      },
    ],
    note: "At the Dec. 15 meeting, Stokes said Richard’s workers say they have not received their raises. Mayor John Horhn said the city would look into it and report back to the council. The day after the March 19, 2024, vote, the Clarion Ledger reported that the council would vote on a new contract; the Wire has not seen its terms.",
    slugs: [STOKES, DEC15],
    sources: [
      {
        label: "City of Jackson, Dec. 15, 2026, council agenda",
        url: "https://jacksonms.gov/agendameeting/regular-city-council-meeting-12-15-2026/",
      },
      {
        label: "City of Jackson, Dec. 15, 2026, meeting video",
        url: "https://jacksonms.new.swagit.com/videos/412766",
      },
    ],
    evidence: [
      { slug: STOKES, quote: "Workers for Richard's Disposal, Jackson's garbage contractor, say they haven't received their raises, Ward 3 Councilman Kenneth Stokes said at Tuesday's City Council meeting." },
      { slug: STOKES, quote: "as the council took up two monthly payments of $870,573 each to the company." },
      { slug: STOKES, quote: "The claims docket, including both payments for September and October trash pickup, then passed 4-3." },
      { slug: STOKES, quote: "The council approved Richard's six-year contract on March 19, 2024, by a 4-3 vote, with Stokes voting no, the Clarion Ledger reported." },
      { slug: STOKES, quote: "The next day, the paper reported that the council would vote on a new contract; the Wire has not seen its terms." },
      { slug: STOKES, quote: "\"We'll look into that and get a determination and report it back to the council,\" Horhn said." },
      { slug: STOKES, quote: "What's next: Horhn said the administration would report back to the council on whether Richard's workers got their raises" },
      { slug: DEC15, quote: "The claims, including two $870,573 monthly payments to Richard's, passed 4-3, though no one on the video said who voted no or why." },
    ],
  },
  {
    id: "ridgeland-delta-waste-solutions-collection",
    government: "City of Ridgeland",
    contractor: "Delta Waste Solutions",
    service: "Garbage collection and brush and limb pickup, starting Oct. 1, 2027",
    status: "awarded",
    asOf: "2026-12-16",
    summary:
      "Ridgeland chose Delta Waste Solutions, a Jackson-based hauler, after a competitive request for proposals; Delta submitted the lowest-priced proposal, WLBT reported. The new service brings automated side-load collection twice a week, brush and limb pickup twice a month and one 65-gallon cart per household.",
    dates: [
      { date: "2026-11-06", label: "Proposals were due." },
      { date: "2026-12-16", label: "The city announced it had chosen Delta." },
      { date: "2027-10-01", label: "Delta’s collection is set to begin." },
    ],
    money: [],
    cost: "The city’s announcement did not include a contract value, and the request for proposals it posted at ridgelandms.org does not show the winning bid.",
    note: "The city says residents should keep following current collection procedures until it announces otherwise.",
    slugs: [DELTA, BRIEF1216],
    sources: [],
    evidence: [
      { slug: DELTA, quote: "Ridgeland has chosen Delta Waste Solutions to run its garbage collection beginning Oct. 1, 2027, the city announced Wednesday." },
      { slug: DELTA, quote: "The Jackson-based hauler submitted the lowest-priced proposal in a competitive request for proposals, according to WLBT, and will move the city from rear-load trucks to automated side-load collection." },
      { slug: DELTA, quote: "The city's announcement did not include a contract value, and the RFP documents posted at ridgelandms.org do not show what the winning bid was." },
      { slug: DELTA, quote: "The city also set a $25,000 bid bond requirement and a Nov. 6, 2026 deadline." },
      { slug: DELTA, quote: "What residents get under the new terms: collection twice a week, brush and limb pickup twice a month, and one 65-gallon cart per household." },
      { slug: DELTA, quote: "The city has not posted the winning proposal." },
      { slug: DELTA, quote: "The transition clock runs to Oct. 1, 2027, and the city says residents should keep following current collection procedures until it announces otherwise." },
      { slug: BRIEF1216, quote: "Ridgeland's mayor and Board of Aldermen selected Delta Waste Solutions for garbage collection beginning Oct. 1, 2027, after a competitive request for proposals, WLBT reported." },
    ],
  },
  {
    id: "ridgeland-waste-management-collection",
    government: "City of Ridgeland",
    contractor: "Waste Management",
    service: "Garbage collection through Sept. 30, 2027",
    status: "in-effect",
    asOf: "2026-12-16",
    summary:
      "Waste Management is Ridgeland’s current garbage hauler. It first told the city it would not renew, then agreed to a one-year extension.",
    dates: [
      { date: "2020-10-01", label: "The current contract began." },
      { date: "2027-09-30", label: "The one-year extension ends." },
    ],
    money: [
      {
        amount: "$16.10",
        measures:
          "What Ridgeland residents pay each month now for residential garbage, according to the city’s Public Works page.",
      },
      {
        amount: "$25.75",
        measures: "The monthly rate now for light commercial service, from the same page.",
      },
      {
        amount: "$6.54",
        measures: "The monthly rate now for residential recycling, from the same page.",
      },
    ],
    cost: "The Wire has not reported what Ridgeland pays Waste Management.",
    slugs: [DELTA],
    sources: [],
    evidence: [
      { slug: DELTA, quote: "Ridgeland's current contract with Waste Management began Oct. 1, 2020." },
      { slug: DELTA, quote: "Waste Management first told the city it would not renew, then agreed to a one-year extension through Sept. 30, 2027, after Public Works Director Alan Hart said the city did not want to be rushed." },
      { slug: DELTA, quote: "Ridgeland residents currently pay $16.10 a month for residential garbage, $25.75 for light commercial service and $6.54 for residential recycling, according to the city's Public Works page." },
    ],
  },
  {
    id: "jackson-waste-management-disposal",
    government: "City of Jackson",
    contractor: "Waste Management",
    service: "Disposal of the city’s household garbage at the Clearview Landfill in Lake",
    status: "last-reported",
    asOf: "2026-09-25",
    summary:
      "Jackson pays Waste Management to take the city’s household garbage to the Clearview Landfill in Lake, according to the city’s 2023 solid waste request for proposals.",
    dates: [],
    money: [
      {
        amount: "$27.56 a ton",
        measures:
          "What Jackson pays Waste Management, according to the city’s 2023 solid waste request for proposals.",
      },
    ],
    note: "The Wire has not reported this agreement’s dates, a council vote on it or whether the rate is still current.",
    slugs: [ECON],
    sources: [],
    evidence: [
      { slug: ECON, quote: "Jackson itself pays Waste Management $27.56 a ton to take the city's household garbage to the Clearview Landfill in Lake, according to the city's 2023 solid waste request for proposals" },
    ],
  },
];

export const WASTE_COVERAGE_PATTERN =
  /landfill|garbage|trash|solid waste|rubbish|recycling|waste (solutions|management)|richard.s disposal/i;

// The newest trash and waste stories, in the order given, without morning briefs.
export function selectWasteCoverage<T extends { slug: string; title: string; dek: string }>(
  posts: T[],
  limit = 10,
): T[] {
  return posts
    .filter((p) => WASTE_COVERAGE_PATTERN.test(`${p.title} ${p.dek}`))
    .filter((p) => !p.slug.startsWith("morning-brief"))
    .slice(0, limit);
}

// Entries grouped by government, in the order each government first appears.
export function groupByGovernment(
  entries: WasteContract[],
): { government: string; entries: WasteContract[] }[] {
  const groups = new Map<string, WasteContract[]>();
  for (const entry of entries) {
    const group = groups.get(entry.government);
    if (group) group.push(entry);
    else groups.set(entry.government, [entry]);
  }
  return Array.from(groups, ([government, list]) => ({ government, entries: list }));
}
