// Test doubles shared by the verify tests. Nothing here touches the network.
import { normalizeText, section } from "./util.mjs";

// routes: { url: { status?, type?, body?, headers? } }. Records every call.
export function makeFetch(routes) {
  const calls = [];
  const impl = async (url) => {
    calls.push(url);
    const r = routes[url];
    if (!r) throw new Error(`no route for ${url}`);
    const headers = { "content-type": r.type ?? "text/html; charset=utf-8", ...(r.headers ?? {}) };
    return new Response(r.body ?? "", { status: r.status ?? 200, headers });
  };
  impl.calls = calls;
  return impl;
}

export const makeResolve = (table) => async (host) => {
  if (!(host in table)) throw new Error(`ENOTFOUND ${host}`);
  return table[host];
};

export const STORY = {
  headline: "Council approves $1.5 million road repair contract",
  body: 'The Jackson City Council approved a $1.5 million contract on Dec. 5, 2026. "We will fix the roads," said Councilman Jones.',
  writerProvider: "writer-co",
};
export const SOURCE_URL = "https://city.example.gov/minutes";
export const SOURCE_TEXT =
  'City Council Minutes. On December 5, 2026 the Jackson City Council voted to approve a road repair contract worth $1,500,000. Councilman Jones said, "We will fix the roads," before the vote passed 5-2.';

export const claimsFor = (sourceRef = SOURCE_URL) => [
  { type: "number", sentence: "Council approves $1.5 million road repair contract", value: "$1.5 million", sourceRef },
  { type: "number", sentence: "The Jackson City Council approved a $1.5 million contract on Dec. 5, 2026.", value: "$1.5 million", sourceRef },
  {
    type: "quote",
    sentence: '"We will fix the roads," said Councilman Jones.',
    value: "We will fix the roads",
    speaker: "Councilman Jones",
    sourceRef,
  },
];

// A model that behaves by role. Override any role with a function.
export function makeModel({ claims, risk, judge, calls = [] } = {}) {
  return async (req) => {
    calls.push(req);
    if (req.role === "classifier") {
      return risk ? risk(req) : { level: "low", categories: [], reasons: [] };
    }
    if (req.system.includes("extract the material factual claims")) {
      return claims ? claims(req) : { claims: claimsFor() };
    }
    const claim = JSON.parse(section(req.user, "CLAIM"));
    const evidence = section(req.user, "EVIDENCE");
    if (judge) return judge(claim, evidence, req);
    return honestJudge(claim, evidence);
  };
}

// Quotes a real snippet of the evidence and answers "supported" with all flags true.
export function honestJudge(claim, evidence) {
  const body = evidence.replace(/^\[passage 1\]\n/, "");
  return {
    source_says: normalizeText(body).slice(0, 80),
    attribution_ok: true,
    meaning_preserved: true,
    units_ok: true,
    date_ok: true,
    quote_exact: true,
    speaker_ok: true,
    verdict: "supported",
    reason: `ok for ${claim.id}`,
  };
}
