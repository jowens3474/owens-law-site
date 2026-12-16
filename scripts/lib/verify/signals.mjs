// Facts read straight off a story SENTENCE. The claim's model-supplied type and
// speaker never decide which checks run; these functions do.
import { normalizeText } from "./util.mjs";

// ---- quotes -----------------------------------------------------------------

// Spans between double quotation marks, then single-quoted spans in what is
// left (apostrophes inside words are not quote marks).
export function quoteSpans(sentence) {
  const text = normalizeText(sentence);
  const spans = [];
  let rest = text;
  for (const m of text.matchAll(/"([^"]+)"/g)) {
    if (m[1].trim()) spans.push({ text: m[1], start: m.index + 1, end: m.index + 1 + m[1].length });
    rest = rest.slice(0, m.index) + " ".repeat(m[0].length) + rest.slice(m.index + m[0].length);
  }
  for (const m of rest.matchAll(/(?<![\p{L}\p{N}])'([^']{2,}?)'(?![\p{L}\p{N}])/gu)) {
    spans.push({ text: m[1], start: m.index + 1, end: m.index + 1 + m[1].length });
  }
  return spans.sort((a, b) => a.start - b.start);
}

export function hasQuote(sentence) {
  return /["“”„‟]/.test(String(sentence ?? "")) || quoteSpans(sentence).length > 0;
}

// An odd number of double quotation marks means a span is open or unmatched.
export function quotesBalanced(sentence) {
  return ((normalizeText(sentence).match(/"/g) ?? []).length & 1) === 0;
}

// ---- attribution ------------------------------------------------------------

const SPEECH =
  "said|says|told|tells|stated|states|wrote|writes|added|adds|argued|noted|announced|explained|testified|declared|replied|responded|insisted|acknowledged|asked";
const NAME_RUN = "[A-Z][A-Za-z'-]*(?:\\s+[A-Z][A-Za-z'-]*){0,3}";
export const ATTRIBUTION_REACH = 80;
const lastWord = (run) => (run.trim().split(/\s+/).pop() ?? "").toLowerCase();

// Every "Name said" / "said Name" / "according to Name" in the text.
export function attributions(text) {
  const found = [];
  const add = (m, name) => found.push({ start: m.index, end: m.index + m[0].length, name: lastWord(name) });
  for (const m of text.matchAll(new RegExp(`(${NAME_RUN})\\s+(?:${SPEECH})\\b`, "g"))) add(m, m[1]);
  for (const m of text.matchAll(
    new RegExp(`\\b(?:said|says|stated|states|wrote|writes|added|adds|noted|[Aa]ccording to)\\s+(${NAME_RUN})`, "g"),
  ))
    add(m, m[1]);
  return found;
}

// The attributions within reach of [qs, qe), nearest first.
export function nearbyAttributions(all, qs, qe) {
  const near = [];
  for (const a of all) {
    if (a.end <= qs && qs - a.end <= ATTRIBUTION_REACH) near.push({ ...a, dist: qs - a.end });
    else if (a.start >= qe && a.start - qe <= ATTRIBUTION_REACH) near.push({ ...a, dist: a.start - qe });
  }
  return near.sort((a, b) => a.dist - b.dist);
}

// The single nearest attributed surname, or null when none or when two
// different names tie.
export function nearestSpeaker(all, qs, qe) {
  const near = nearbyAttributions(all, qs, qe);
  if (!near.length) return null;
  if (near.some((a) => a.dist === near[0].dist && a.name !== near[0].name)) return null;
  return near[0].name;
}

export const lastName = (speaker) => {
  const words = String(speaker ?? "").replace(/[.,]/g, " ").split(/\s+/).filter(Boolean);
  while (words.length > 1 && /^(jr|sr|ii|iii|iv)$/i.test(words[words.length - 1])) words.pop();
  return (words[words.length - 1] ?? "").toLowerCase().replace(/[^a-z0-9'-]/g, "");
};

// The surname the SENTENCE attributes its quotes to, using the same pattern as
// evidence attribution. null when the sentence has no quote, any quoted span
// has no clear nearest speaker, or the spans name different speakers.
export function deriveSpeaker(sentence) {
  const text = normalizeText(sentence);
  const spans = quoteSpans(text);
  if (!spans.length) return null;
  // Attributions inside a quoted span are the quote's own words, not the framing.
  const all = attributions(text).filter((a) => !spans.some((s) => a.start >= s.start - 1 && a.end <= s.end + 1));
  const names = new Set();
  for (const s of spans) {
    const name = nearestSpeaker(all, s.start - 1, s.end + 1);
    if (!name) return null;
    names.add(name);
  }
  return names.size === 1 ? [...names][0] : null;
}

// ---- dates ------------------------------------------------------------------

export const MONTHS = ["january", "february", "march", "april", "may", "june", "july", "august", "september", "october", "november", "december"];
export const MONTH_RE = "(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)";
export const monthIndex = (name) => MONTHS.findIndex((m) => m.startsWith(name.slice(0, 3).toLowerCase()));
export const WEEKDAYS = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"];
export const WEEKDAY_RE = "(sun(?:day)?|mon(?:day)?|tue(?:s(?:day)?)?|wed(?:nesday)?|thu(?:r(?:s(?:day)?)?)?|fri(?:day)?|sat(?:urday)?)";
export const weekdayIndex = (name) => WEEKDAYS.findIndex((d) => d.startsWith(name.slice(0, 3).toLowerCase()));

// Capitalized month names only: "may" as a verb is not a date.
const MONTH_NAME_CAP =
  /\b(?:January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sept?|Oct|Nov|Dec)\b/;
const WEEKDAY_DATE = new RegExp(
  `\\b${WEEKDAY_RE}\\.?,?\\s+(?:the\\s+\\d{1,2}(?:st|nd|rd|th)?\\b|\\d{1,2}(?:st|nd|rd|th)\\b|\\d{1,2}/\\d{1,2}\\b)`,
  "i",
);
const NUMERIC_DATE = /(?<![\d/])\d{1,2}\/\d{1,2}\/\d{2,4}(?![\d/])/;
const YEAR_UNIT =
  "%|percent|per cent|dollars?|acres?|miles?|feet|tons?|gallons?|people|residents|students|votes|jobs|homes|units|households|workers|employees|cases|vehicles|cars|signatures|ballots";

// Four-digit years, ignoring figures such as "$2000" or "2000 people".
export function yearsIn(text) {
  const out = new Set();
  for (const m of normalizeText(text).matchAll(new RegExp(`(?<![\\d$.,/])\\b((?:19|20)\\d{2})\\b(?![.,]\\d)(?!\\s*(?:${YEAR_UNIT}))`, "gi"))) {
    out.add(m[1]);
  }
  return out;
}

export function hasDateSignal(sentence) {
  const s = normalizeText(sentence);
  return MONTH_NAME_CAP.test(s) || yearsIn(s).size > 0 || WEEKDAY_DATE.test(s) || NUMERIC_DATE.test(s);
}

// ---- coverage ---------------------------------------------------------------

const BOILERPLATE = [
  /^this (?:story|article|report|post) (?:will be|is being|has been|was|is) (?:updated|corrected|developing)(?: (?:as|when|with) (?:more|new) (?:information|details) (?:becomes|become|is|are) available)?\.?$/i,
  /^this is a developing story\.?$/i,
  /^(?:more|further) details (?:are |will be )?(?:to follow|expected|forthcoming)\.?$/i,
  /^(?:check back|stay tuned) for (?:more )?(?:updates|details|information)\.?$/i,
];

// Every story sentence must be covered by a claim unless it is listed
// boilerplate (or has no letters or digits at all); length never exempts it.
export function needsCoverage(sentence) {
  const s = normalizeText(sentence);
  return /[\p{L}\p{N}]/u.test(s) && !BOILERPLATE.some((re) => re.test(s));
}
