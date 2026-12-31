// The publisher's records-only policy. The Wire posts the agendas and minutes
// of each body listed here as records only, so no desk writes a story, a brief
// item or a summary about its meetings, votes or actions. The writers' prompt
// text and the checks on a draft live here so the desks cannot drift apart,
// and so they can be tested without importing a desk script (those run main()
// the moment they are imported). To add a body, add an entry to
// RECORDS_ONLY_BODIES; docs/EDITORIAL-DIRECTION.md lists them too.

// patterns are matched case-insensitively and must not carry the g flag. Use
// \s+ between words so extra spaces and line breaks still match.
export const RECORDS_ONLY_BODIES = [
  {
    name: "Hinds County Economic Development Authority",
    short: "HCEDA",
    patterns: [
      /\bHinds\s+County\s+Economic\s+Development\s+(?:Authority|District)\b/i,
      /\bHinds\s+County\s+EDA\b/i,
      /\bHCEDA\b/i,
      /\bHinds\s+County['\u2019]s\s+economic\s+development\s+authority\b/i,
    ],
  },
];

const ONE_BODY = RECORDS_ONLY_BODIES.length === 1;
const NAMES = RECORDS_ONLY_BODIES.map((b) => `the ${b.name} (${b.short})`).join(" and ");

export const RECORDS_ONLY_RULE = `RECORDS-ONLY BODIES. Under the publisher's policy the Wire posts the agendas and minutes of ${NAMES} as records only. Do not write a story, a brief item or a summary about ${ONE_BODY ? "that authority's" : "any of those bodies'"} meetings, votes, decisions, staff statements or other actions, and do not choose it as a topic. If another public body's own record names ${ONE_BODY ? "the authority" : "one of them"} (for example a county or state agenda item), you may report that body's action and name the authority once as the record names it, without describing, explaining or characterizing what the authority itself did or decided. Never put the authority in a headline, summary line or brief item heading.`;

const HEADING_MAX_WORDS = 12;

const text = (v) => (typeof v === "string" ? v : "");

// How many times a listed body is named in a string.
function mentions(body, value) {
  return body.patterns.reduce(
    (n, p) => n + (text(value).match(new RegExp(p.source, `${p.flags}g`))?.length ?? 0),
    0,
  );
}

// The "Short headline phrase" of a Morning Brief item, or "".
function headingOf(paragraph) {
  const end = paragraph.indexOf(": ");
  if (end < 0) return "";
  const heading = paragraph.slice(0, end);
  return heading.trim().split(/\s+/).length <= HEADING_MAX_WORDS ? heading : "";
}

const problem = (body, what) =>
  `records-only policy: ${what} the ${body.name}; the Wire posts that body's agendas and minutes as records only, so choose a different story or remove the item`;

/**
 * Problems with a draft under the records-only policy; empty when it is fine.
 * One or two passing mentions deeper in a story are allowed. With isBrief, each
 * body paragraph is its own item and may name a listed body only once.
 */
export function recordsOnlyProblems({ title, dek, seoTitle, body, isBrief = false } = {}) {
  const paragraphs = (Array.isArray(body) ? body : []).map(text);
  const problems = [];
  for (const listed of RECORDS_ONLY_BODIES) {
    for (const [label, value] of [["headline", title], ["summary line", dek], ["search title", seoTitle]]) {
      if (mentions(listed, value)) problems.push(problem(listed, `the ${label} names`));
    }
    const counts = paragraphs.map((p) => mentions(listed, p));
    paragraphs.forEach((p, i) => {
      if (mentions(listed, headingOf(p))) {
        problems.push(problem(listed, `the heading of paragraph ${i + 1} names`));
      } else if (isBrief && counts[i] >= 2) {
        problems.push(problem(listed, `item ${i + 1} is about`));
      }
    });
    if (!isBrief && counts[0]) problems.push(problem(listed, "the first paragraph names"));
    const named = counts.filter(Boolean).length;
    if (named >= 3) problems.push(problem(listed, `${named} paragraphs name`));
  }
  return problems;
}

/** A problem with an assignment or chosen topic, or "" when it is fine. */
export function recordsOnlyTopicProblem(value) {
  const listed = RECORDS_ONLY_BODIES.find((b) => mentions(b, value));
  return listed ? problem(listed, "the topic names") : "";
}
