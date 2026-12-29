// The publisher's standard that every story links directly to the primary
// sources it relies on. Desks publish those addresses in the story's note, which
// the article page turns into links. Shared here so the desks cannot drift
// apart, and so it can be tested without importing a desk script (those run
// main() the moment they are imported). The report for warnings that do not
// stop a story lives here for the same reason.
//
// An address is published only if it is https and a research tool returned or
// opened it in this run, so a made-up link cannot reach a reader.

import { appendFileSync } from "node:fs";

export const MAX_NOTE_SOURCES = 8;

export const LONGER_FEEDBACK = "Feedback for next time: Great job. Next one, make it longer.";
export const FORMAT_FEEDBACK = "Feedback for next time: Great job. Next one, keep paragraphs to 4 sentences and sentences under 40 words.";

/** Log a published story's warnings and feedback, and add them to the run summary. */
export function reportWarnings(label, warnings, feedback) {
  if (!warnings.length) return;
  const lines = [...warnings.map((w) => `warning (published anyway): ${w}`), ...feedback];
  for (const line of lines) console.log(`[${label}] ${line}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    try {
      appendFileSync(process.env.GITHUB_STEP_SUMMARY, ["## Warnings (published anyway)", "", ...lines.map((l) => `- ${l}`), ""].join("\n") + "\n");
    } catch {
      /* the summary is a convenience */
    }
  }
}

export const SOURCE_LINKS_RULE = `SOURCE LINKS, required
- List in sources the full https address of every primary source the story relies on (agency page, document, filing, agenda, court record, dataset), primary sources first, then any news reports used.
- Copy each address exactly as a tool returned it or as you opened it with fetch_url. Never write one from memory, guess one or edit one. A story with no such address is not published.`;

export const NO_SOURCE_PROBLEM =
  "sources must hold at least one full https address that a tool returned or you opened with fetch_url in this run, copied exactly. None of the listed addresses qualifies.";

// The address as it will be published, or "" when it cannot be: not https,
// credentials in it, or a form the article page would link only in part.
function publishable(raw) {
  const s = typeof raw === "string" ? raw.trim() : "";
  if (!/^https:\/\//i.test(s) || /\s/.test(s)) return "";
  let u;
  try {
    u = new URL(s);
  } catch {
    return "";
  }
  if (u.username || u.password) return "";
  // lib/linkify.ts ends a link at an apostrophe and drops closing punctuation.
  const href = u.href.replace(/'/g, "%27");
  const unmatched = href.endsWith(")") && href.split(")").length > href.split("(").length;
  return /[.,;:\]]$/.test(href) || unmatched ? "" : href;
}

// For matching a draft's address with a tool's: a leading www. and a trailing
// slash do not count. Path, query and fragment must match.
function matchKey(href) {
  const u = new URL(href);
  return `${u.host.replace(/^www\./, "")}${u.pathname.replace(/\/+$/, "")}${u.search}${u.hash}`;
}

/**
 * The listed addresses that may be published, in the draft's order, without
 * repeats, at most MAX_NOTE_SOURCES. `seen` holds the addresses tools returned
 * or opened; the tool's form of each address is the one returned.
 */
export function acceptedSources(listed, seen) {
  const known = new Map();
  for (const raw of seen ?? []) {
    const href = publishable(raw);
    if (href) known.set(matchKey(href), href);
  }
  const out = new Set();
  for (const raw of Array.isArray(listed) ? listed : []) {
    const href = publishable(raw);
    const match = href && known.get(matchKey(href));
    if (match) out.add(match);
  }
  return [...out].slice(0, MAX_NOTE_SOURCES);
}

/** "Sources: <url>; <url>", after any existing note. */
export function sourceNote(urls, existing = "") {
  const list = urls.length ? `Sources: ${urls.join("; ")}` : "";
  return [existing.trim(), list].filter(Boolean).join(" ");
}

// Document text quoted inside these replies. A link there is not one the tool returned.
const QUOTED_TEXT = {
  hinds_supervisors: /\n\nNewest readable [\s\S]*/,
  rankin_supervisors: /\n\nNewest file \([\s\S]*/,
  madison_supervisors: /(?<=upcoming agenda \([^\n]*\n)[\s\S]*?(?=\n\n|$)/,
  public_notices: /^  .*$/gm,
  psc_dockets: /^  - .*$/gm,
  get_owens_case_docket: /[\s\S]*/,
};

/**
 * The addresses a news or brief desk run has seen, read from its messages: a
 * fetch_url that succeeded, the result addresses of a web_search (not addresses
 * quoted inside a result's text), and the links in a data tool's reply.
 * `dataTools` names those tools. Failed calls and unknown tools count for
 * nothing.
 */
export function seenUrls(messages, dataTools) {
  const calls = new Map();
  for (const m of messages) {
    for (const tc of (m.role === "assistant" && m.tool_calls) || []) calls.set(tc.id, tc.function);
  }
  const seen = new Set();
  for (const m of messages) {
    const call = m.role === "tool" && calls.get(m.tool_call_id);
    if (!call || typeof m.content !== "string") continue;
    if (call.name === "fetch_url") {
      // Only the reply to a completed fetch starts "[content type]". A call
      // that failed or was never run does not count.
      if (!m.content.startsWith("[")) continue;
      try {
        seen.add(JSON.parse(call.arguments).url);
      } catch {
        /* the fetch never ran */
      }
    } else if (call.name === "web_search") {
      // scripts/lib/search.mjs: blank line between results, address on line two.
      for (const block of m.content.split(/\n\n+/)) {
        const url = block.match(/^\[\d+\] .*\nURL: (\S+)/)?.[1];
        if (url) seen.add(url);
      }
    } else if (dataTools.has(call.name)) {
      if (/^(Error parsing|[\w ]+ unavailable)/i.test(m.content)) continue;
      const quoted = QUOTED_TEXT[call.name];
      const text = quoted ? m.content.replace(quoted, "") : m.content;
      for (const found of text.match(/https:\/\/[^\s<>"|]+/g) ?? []) {
        const url = found.replace(/[.,;:\]]+$/, "").replace(/^([^(]*)\)$/, "$1");
        // A reply that repeats the query back does not make its address seen.
        if (!call.arguments.includes(url)) seen.add(url);
      }
    }
  }
  return seen;
}

/**
 * Send a publish call back: push the assistant message, the reason as the reply
 * to the publish call, and a reply for every other call in the message, so the
 * next request has no tool_call without one.
 */
export function pushRejection(messages, msg, publishCall, content) {
  messages.push(msg);
  for (const tc of msg.tool_calls) {
    messages.push({
      role: "tool",
      tool_call_id: tc.id,
      content: tc.id === publishCall.id ? content : "Not run: the draft was sent back. Fix it first.",
    });
  }
}
