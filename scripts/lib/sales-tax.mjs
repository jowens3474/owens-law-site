// Sales tax diversions to cities, from the Mississippi Department of
// Revenue's monthly "Diversions to Cities from Sales Tax Collections"
// report. Each report lists, for every city, the diversion for the month,
// the same month a year earlier, and fiscal-year-to-date totals for both
// years (Mississippi's fiscal year starts July 1).
//
// DOR posts the reports as PDF and XLSX under
// https://www.dor.ms.gov/forms-resources/statistics-publications/diversions-cities-sales-tax-collections
// with file names like stats_div0826_0.pdf (MMYY plus an occasional suffix).

import { readFileSync, writeFileSync } from "node:fs";
import { fetchUrl } from "./fetch-url.mjs";

export const DOR_LISTING =
  "https://www.dor.ms.gov/forms-resources/statistics-publications/diversions-cities-sales-tax-collections";
const DOR_ORIGIN = "https://www.dor.ms.gov";
const UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 TheJacksonWire/1.0";

// Metro cities in the order the tracker shows them. Names must match the
// report's spelling (case-insensitive).
export const METRO_CITIES = [
  "Jackson",
  "Ridgeland",
  "Madison",
  "Flowood",
  "Pearl",
  "Brandon",
  "Clinton",
  "Byram",
  "Canton",
  "Richland",
  "Florence",
  "Raymond",
  "Terry",
  "Edwards",
  "Bolton",
  "Pelahatchie",
];

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** "2026-08" -> "August 2026" */
export function monthLabel(ym) {
  const [y, m] = ym.split("-").map(Number);
  return `${MONTHS[m - 1]} ${y}`;
}

/** Shift "2026-08" by n months. */
export function shiftMonth(ym, n) {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

/**
 * Read the DOR listing page and return one report link per month, newest
 * month first: [{ month: "2026-08", url, revised }]. DOR names files
 * stats_divMMYY.pdf, sometimes with a numeric suffix (stats_div0826_0.pdf
 * is an ordinary first posting) and sometimes with "revised" and a date in
 * the name. When a month has several files, a name that says "revised"
 * wins; otherwise the highest numeric suffix wins; ties keep the first
 * link on the page.
 */
export async function listReports(opts = {}) {
  let html;
  try {
    html = await fetchListing(opts);
  } catch (e) {
    // Only a 403 on the listing page triggers the probe fallback; anything
    // else, or no processed month to probe from, keeps the original failure.
    if (e.status !== 403 || !opts.processed) throw e;
    return probeReports(opts.processed, e, opts);
  }
  return pickReports(html);
}

/**
 * Fallback for a blocked (403) listing page: DOR serves the report files to
 * automated clients even when it refuses the listing, so probe the direct
 * file URLs for the month after the newest processed month. The processed
 * month itself is returned as recorded, not probed. Revised files ("revised" in the name) cannot be discovered
 * by probing; the listing stays the primary path for those. `processed` is
 * { month, url } for the newest month already in the dataset. Any probe
 * status other than 200 or 404 throws.
 */
async function probeReports(processed, blocked, { fetchImpl = fetch, log = () => {} } = {}) {
  const next = shiftMonth(processed.month, 1);
  log(`DOR listing blocked (${blocked.status}); probing report files directly (revised files cannot be found this way)`);
  const found = [];
  const url = await probeMonth(next, fetchImpl);
  if (url) found.push({ month: next, url, revised: false });
  else log(`listing blocked (403); next report ${monthLabel(next)} not posted yet`);
  // The processed month is returned exactly as recorded, never probed, so a
  // revised file's url is not replaced by the plain one.
  found.push({ month: processed.month, url: processed.url, revised: processed.revised ?? false });
  return found;
}

/** Highest-suffix file for a month that answers 200, or null if all are 404. */
async function probeMonth(ym, fetchImpl) {
  const [y, m] = ym.split("-");
  const base = `${DOR_ORIGIN}/sites/default/files/statistics/stats_div${m}${y.slice(2)}`;
  let hit = null;
  for (const suffix of ["", "_0", "_1", "_2"]) {
    const url = `${base}${suffix}.pdf`;
    const init = { headers: { "User-Agent": UA } };
    let res = await fetchImpl(url, { ...init, method: "HEAD" });
    if (res.status === 405) {
      res = await fetchImpl(url, { ...init, method: "GET" });
      res.body?.cancel();
    }
    if (res.status === 200) hit = url;
    else if (res.status !== 404) throw new Error(`DOR file probe HTTP ${res.status} for ${url}`);
  }
  return hit;
}

/** Response headers worth printing when the DOR site refuses a request. */
export function interestingHeaders(headers) {
  const out = {};
  for (const [k, v] of headers.entries()) {
    const key = k.toLowerCase();
    if (key === "server" || key === "cf-ray" || key === "cf-mitigated" || key === "retry-after" || key === "via" || key.startsWith("x-")) {
      out[key] = String(v).slice(0, 120);
    }
  }
  return out;
}

/**
 * GET the listing page. On a non-200, retry once after a backoff, then throw
 * an error that says what the server sent (status, headers of interest, a
 * short body excerpt) so a block can be diagnosed from the run log. The
 * failure is never swallowed.
 */
export async function fetchListing({ fetchImpl = fetch, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), backoffMs = 5000 } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const res = await fetchImpl(DOR_LISTING, { headers: { "User-Agent": UA, Accept: "text/html" } });
      if (res.ok) return await res.text();
      let body = "";
      try {
        body = (await res.text()).replace(/\s+/g, " ").trim().slice(0, 200);
      } catch {
        // unreadable body
      }
      const hdrs = JSON.stringify(interestingHeaders(res.headers));
      lastError = new Error(`DOR listing HTTP ${res.status} (attempt ${attempt}/2) headers=${hdrs} body="${body}"`);
      lastError.status = res.status;
    } catch (e) {
      lastError = new Error(`DOR listing request failed (attempt ${attempt}/2): ${e.message}`);
    }
    if (attempt < 2) await sleep(backoffMs);
  }
  throw lastError;
}

/** Pure part of listReports, for tests. */
export function pickReports(html) {
  const byMonth = new Map();
  for (const m of html.matchAll(/href=["']([^"']*stats_div(\d{2})(\d{2})[^"']*\.pdf)["']/gi)) {
    const href = m[1];
    const mm = Number(m[2]);
    const yy = Number(m[3]);
    if (mm < 1 || mm > 12) continue;
    const month = `20${String(yy).padStart(2, "0")}-${String(mm).padStart(2, "0")}`;
    const url = href.startsWith("http") ? href : `${DOR_ORIGIN}${href}`;
    const name = decodeURIComponent(href.split("/").pop() || "");
    const revised = /revis/i.test(name);
    const suffix = Number((name.match(/_(\d+)\.pdf$/i) || [])[1] ?? -1);
    const rank = (revised ? 1000 : 0) + suffix;
    const prev = byMonth.get(month);
    if (!prev || rank > prev.rank) byMonth.set(month, { month, url, revised, rank });
  }
  return [...byMonth.values()]
    .sort((a, b) => b.month.localeCompare(a.month))
    .map(({ month, url, revised }) => ({ month, url, revised }));
}

const NUM = String.raw`\$?\s*\(?-?[\d,]+\.\d{2}\)?(?:\s*\$)?`;

function toNumber(s) {
  const neg = /\(/.test(s) || /-/.test(s);
  const v = Number(String(s).replace(/[^\d.]/g, ""));
  return neg ? -v : v;
}

/**
 * Parse the text of one report into { city: { month, priorYear, fytd,
 * fytdPrior } } for the metro cities. The PDF text runs every city on one
 * long line per page, separated by runs of spaces, with "$" markers on the
 * first row. A city name must be followed directly by four money values,
 * which keeps "Jackson" from matching "Jackson State University".
 */
export function parseReport(text, cities = METRO_CITIES) {
  const out = {};
  const flat = text.replace(/\r/g, "").replace(/\s+/g, " ");
  for (const city of cities) {
    const name = city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(String.raw`(?:^|\s)${name}\s+(${NUM})\s+(${NUM})\s+(${NUM})\s+(${NUM})(?=\s|$)`, "i");
    const m = flat.match(re);
    if (!m) continue;
    out[city] = {
      month: toNumber(m[1]),
      priorYear: toNumber(m[2]),
      fytd: toNumber(m[3]),
      fytdPrior: toNumber(m[4]),
    };
  }
  return out;
}

/** The report month named in the text ("August"), if present. */
export function reportMonthName(text) {
  const m = text.match(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\s+July 1 to Date/);
  return m ? m[1] : null;
}

/** Fetch a report PDF and parse it. */
export async function readReport(url, cities = METRO_CITIES) {
  const { text } = await fetchUrl(url);
  const rows = parseReport(text, cities);
  if (!rows.Jackson) {
    throw new Error(`Could not find Jackson in ${url} (text ${text.length} chars)`);
  }
  return { rows, text };
}

export function pct(now, before) {
  if (!before) return null;
  return ((now - before) / before) * 100;
}

export function money(n) {
  return "$" + Math.round(n).toLocaleString("en-US");
}

// --- dataset ---------------------------------------------------------------------


export const DATA_FILE = "data/sales-tax-diversions.json";

export function loadDataset(file = DATA_FILE) {
  try {
    const d = JSON.parse(readFileSync(file, "utf8"));
    d.cities = d.cities || METRO_CITIES;
    d.months = d.months || {};
    d.reports = d.reports || {};
    return d;
  } catch {
    return { updated: null, cities: METRO_CITIES, months: {}, reports: {} };
  }
}

export function saveDataset(d, file = DATA_FILE) {
  const months = Object.fromEntries(Object.entries(d.months).sort(([a], [b]) => a.localeCompare(b)));
  const reports = Object.fromEntries(Object.entries(d.reports).sort(([a], [b]) => a.localeCompare(b)));
  writeFileSync(file, JSON.stringify({ ...d, months, reports }, null, 2) + "\n");
}

/**
 * Merge one parsed report into the dataset. The report's month gets amount
 * and fiscal-year-to-date for every city; the same month a year earlier
 * gets its amount (and FYTD) filled in when no report of its own has been
 * read yet.
 */
export function mergeReport(d, month, rows, url, { revised = false, fetched = new Date().toISOString().slice(0, 10) } = {}) {
  const prior = shiftMonth(month, -12);
  d.months[month] = d.months[month] || {};
  d.months[prior] = d.months[prior] || {};
  for (const [city, r] of Object.entries(rows)) {
    d.months[month][city] = { amount: r.month, fytd: r.fytd };
    if (!d.reports[prior]) d.months[prior][city] = { amount: r.priorYear, fytd: r.fytdPrior };
  }
  d.reports[month] = { url, fetched, revised };
  d.updated = fetched;
  return d;
}

/** Sorted list of months the dataset has an amount for a city. */
export function citySeries(d, city) {
  return Object.keys(d.months)
    .filter((ym) => d.months[ym][city] && typeof d.months[ym][city].amount === "number")
    .sort()
    .map((ym) => ({ month: ym, amount: d.months[ym][city].amount, fytd: d.months[ym][city].fytd ?? null }));
}

/** { processed: { month, url } } for the newest month in the dataset, or {}. */
export function processedOpt(d) {
  const month = Object.keys(d.reports).sort().pop();
  return month ? { processed: { month, url: d.reports[month].url } } : {};
}

/**
 * Fetch every report the dataset is missing, newest first, up to `limit`
 * reports. Returns the months that were added.
 */
export async function backfill(d, { limit = 14, log = () => {}, ...listOpts } = {}) {
  const reports = await listReports({ ...listOpts, ...processedOpt(d), log });
  const added = [];
  for (const r of reports) {
    if (added.length >= limit) break;
    const have = d.reports[r.month];
    // Re-read a month only when DOR lists a different file for it than the
    // one on record (a revision or replacement).
    if (have && have.url === r.url) continue;
    log(`${have ? "re-reading" : "reading"} ${r.month} ${r.url}`);
    try {
      const { rows } = await readReport(r.url);
      mergeReport(d, r.month, rows, r.url, { revised: r.revised });
      added.push(r.month);
    } catch (e) {
      log(`skip ${r.month}: ${e.message}`);
    }
  }
  return added;
}

/** The metro table for one month, with year-over-year changes, as text. */
export function renderMonthTable(d, month) {
  const prior = shiftMonth(month, -12);
  const lines = [
    `Sales tax diversions paid to metro Jackson cities, ${monthLabel(month)} vs ${monthLabel(prior)} (Mississippi Department of Revenue):`,
    "",
  ];
  const rows = [];
  for (const city of d.cities) {
    const now = d.months[month]?.[city];
    const then = d.months[prior]?.[city];
    if (!now) continue;
    const change = then ? pct(now.amount, then.amount) : null;
    rows.push({ city, now, then, change });
  }
  rows.sort((a, b) => b.now.amount - a.now.amount);
  const signed = (v) => `${v >= 0 ? "+" : ""}${v.toFixed(1)}%`;
  for (const r of rows) {
    const fyChange = r.now.fytd != null && r.then?.fytd != null ? pct(r.now.fytd, r.then.fytd) : null;
    const fy =
      r.now.fytd != null && r.then?.fytd != null
        ? ` | FYTD ${money(r.now.fytd)} vs ${money(r.then.fytd)}${fyChange != null ? ` (${signed(fyChange)})` : ""}`
        : "";
    const yoy = r.then ? ` vs ${money(r.then.amount)} a year earlier${r.change != null ? ` (${signed(r.change)})` : ""}` : "";
    lines.push(`- ${r.city}: ${money(r.now.amount)}${yoy}${fy}`);
  }
  const src = d.reports[month]?.url;
  if (src) lines.push("", `Source: ${src}`);
  return lines.join("\n");
}
