// Reader service items the editor assigns to the Morning Brief on given dates.
// The list is data/brief-features.json, an array of
//   { id, dates, topic, facts, link, sources }
// On a listed date the brief writer is told to make one of its five items this
// one. On any other date the brief runs as usual.
//
// This lives apart from scripts/morning-brief.mjs because that file runs its
// main() the moment it is imported, which would make these functions
// impossible to test alone.

import { readFileSync } from "node:fs";

export const BRIEF_FEATURES_FILE = "data/brief-features.json";

const LINK_PREFIX = "https://www.thejacksonwire.com/";
const MAX_FACTS = 8;
const MAX_FACT_LENGTH = 400;
const MAX_SOURCES = 4;

// Control, format (bidi, zero-width, soft hyphen, Unicode tag characters),
// private-use, surrogate and unassigned code points, and variation selectors:
// anything invisible that could carry hidden text to the writer. The same set
// as scripts/lib/assignment-intake.mjs.
const UNSAFE = /[\p{Cc}\p{Cf}\p{Co}\p{Cs}\p{Cn}\p{Variation_Selector}]/u;
// En dash and em dash, by code point so this file contains neither.
const DASHES = [0x2013, 0x2014].map((c) => String.fromCharCode(c));

const isClean = (v) =>
  typeof v === "string" &&
  v.trim() !== "" &&
  !UNSAFE.test(v) &&
  !DASHES.some((d) => v.includes(d));

const isDate = (v) => {
  if (!isClean(v) || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};

const listOf = (v, max, test) =>
  Array.isArray(v) && v.length >= 1 && v.length <= max && v.every(test);

function isValid(f) {
  return (
    !!f &&
    typeof f === "object" &&
    isClean(f.id) &&
    isClean(f.topic) &&
    listOf(f.dates, Infinity, isDate) &&
    listOf(f.facts, MAX_FACTS, (s) => isClean(s) && [...s].length <= MAX_FACT_LENGTH) &&
    isClean(f.link) &&
    f.link.startsWith(LINK_PREFIX) &&
    listOf(f.sources, MAX_SOURCES, (s) => isClean(s) && s.startsWith("https://"))
  );
}

// The parsed list, or [] when the file is missing, unreadable, not valid JSON
// or not an array, so a mistake in the list never stops the brief.
export function readBriefFeatures(file = BRIEF_FEATURES_FILE) {
  try {
    const parsed = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

// The first valid entry for the date, or null. Invalid entries are skipped.
export function featureFor(list, todayIso) {
  if (!Array.isArray(list)) return null;
  return list.find((f) => isValid(f) && f.dates.includes(todayIso)) ?? null;
}

// The block added to the end of the brief writer's user prompt.
export function featurePrompt(feature) {
  return [
    "TODAY'S READER SERVICE ITEM",
    "The editor assigned this reader service item for today.",
    "- Exactly one of the five items must be this one.",
    "- Place it fourth or fifth unless it is the day's biggest news.",
    "- It counts as one of the non-business items. The rule against repeating recent articles does not apply to it.",
    "- Before writing it, call fetch_url on each source listed below and check the facts below against those pages.",
    "- If a source page now says something different or newer (for example, the city has posted a schedule), report what the page says and attribute it to the city. Otherwise use only the facts below.",
    "- Do not state any makeup pickup date as fact unless a source page names it.",
    "- Keep the item within the normal 70 to 130 words, with a 3 to 9 word headline phrase.",
    `- End the item by sending readers to the Wire's guide. Write the full link exactly as ${feature.link} in plain text: no markdown, no brackets, no shortened or relative path.`,
    "",
    `Topic: ${feature.topic}`,
    "Facts:",
    ...feature.facts.map((fact, i) => `${i + 1}. ${fact}`),
    "Sources:",
    ...feature.sources.map((s) => `- ${s}`),
    `Link: ${feature.link}`,
  ].join("\n");
}
