// The publication gate. Every verdict is computed here, in code, from facts the
// gate gathered itself. Model output is evidence to be cross-checked, never a
// decision. In enforce and degraded modes `release` is true only for a complete
// approve record; any dependency failure holds.
import { extractClaims } from "./claims.mjs";
import { guardedFetch } from "./fetch-guard.mjs";
import { judgeClaim } from "./judge.mjs";
import { classifyRisk } from "./risk.mjs";
import { sha256, storyProblem, storyText, wrapModel } from "./util.mjs";

export const MODES = ["shadow", "enforce", "degraded"];
export const STATE_KEY = "verify:gate-state";

export class ModeError extends Error {
  constructor(message) {
    super(message);
    this.name = "ModeError";
  }
}
export class ProviderError extends Error {
  constructor(message) {
    super(message);
    this.name = "ProviderError";
  }
}

const sameProvider = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
const normUrl = (s) => String(s ?? "").trim().replace(/\/+$/, "").toLowerCase();

function findSource(ref, sources) {
  if (!ref) return null;
  const r = normUrl(ref);
  return (
    sources.find(
      (s) => (s.url && (normUrl(s.url) === r || r.includes(normUrl(s.url)))) || (s.name && normUrl(s.name) === r),
    ) ?? null
  );
}

// Independent of how the verdict was reached: a record may release only if it
// is, on its face, a complete approval.
function isCompleteApproval(r) {
  return (
    r.verdict === "approve" &&
    r.risk?.level === "low" &&
    r.risk?.modelOk === true &&
    Array.isArray(r.claims) &&
    r.claims.length > 0 &&
    r.claims.every((c) => c.verdict === "supported") &&
    Array.isArray(r.uncovered) &&
    r.uncovered.length === 0 &&
    Array.isArray(r.sources) &&
    r.sources.some((s) => s.fetched === true) &&
    r.sources.every((s) => s.fetched === true && typeof s.sha256 === "string") &&
    r.reasons.length === 0
  );
}

async function gather({ story, sources, deps, model }) {
  const { claims, discarded, uncovered } = await extractClaims({ story, model, sources });
  const risk = await classifyRisk({ story, model, watchlist: deps.watchlist ?? [] });

  // Desk-supplied text is dropped on purpose: only the gate's own fetch counts.
  // deps.fetchSource is a TEST SEAM: production wiring must not set it (the record's evidenceVia says which path ran).
  const fetchSource =
    deps.fetchSource ??
    ((url) =>
      guardedFetch(url, {
        fetchImpl: deps.fetchImpl,
        resolveImpl: deps.resolveImpl,
        allowHosts: deps.allowHosts,
        maxBytes: deps.maxBytes,
        timeoutMs: deps.fetchTimeoutMs,
        now: deps.now,
      }));
  const listed = sources.map((s) => ({ url: s.url ?? null, name: s.name ?? null }));
  const fetched = [];
  for (const s of listed) {
    const ref = s.url ?? s.name;
    if (!s.url) {
      fetched.push({ ...s, ref, fetched: false, error: "no_url_to_fetch" });
      continue;
    }
    try {
      const r = await fetchSource(s.url);
      fetched.push({ ...s, ref, fetched: true, finalUrl: r.finalUrl, status: r.status, sha256: r.sha256, fetchedAt: r.fetchedAt, binary: Boolean(r.binary), text: r.text });
    } catch (err) {
      fetched.push({ ...s, ref, fetched: false, error: err?.reason ?? err?.message ?? "fetch_failed" });
    }
  }
  if (fetched.length > 0 && fetched.every((f) => !f.fetched)) {
    const err = new Error(`no source could be fetched: ${fetched.map((f) => `${f.ref}=${f.error}`).join("; ")}`);
    err.dependency = true;
    throw err;
  }

  const results = [];
  for (const claim of claims) {
    const src = findSource(claim.sourceRef, fetched);
    const meta = { id: claim.id, type: claim.type, sentence: claim.sentence, sourceRef: claim.sourceRef };
    if (!src) {
      results.push({ ...meta, verdict: "cannot_check", reason: "no_cited_source", source: null });
    } else if (!src.fetched) {
      results.push({ ...meta, verdict: "cannot_check", reason: `source_unfetched:${src.error}`, source: src.ref });
    } else if (src.binary) {
      results.push({ ...meta, verdict: "cannot_check", reason: "binary_source_not_parsed", source: src.ref });
    } else {
      const j = await judgeClaim({ claim, evidence: src.text, model });
      results.push({ ...meta, ...j, source: src.ref });
    }
  }
  // One bad answer costs that claim. Nothing but bad answers is a broken judge.
  const asked = results.filter((r) => r.askedModel);
  if (asked.length > 1 && asked.every((r) => r.reason === "judge_answer_malformed")) {
    throw new Error("every judge answer was malformed");
  }
  const publicSources = fetched.map((f) => {
    const rest = { ...f };
    delete rest.text;
    return rest;
  });
  return { claims: results, discarded, uncovered, risk, sources: publicSources };
}

function decide(facts, { revision, maxRevisions }) {
  const reasons = [];
  const { risk, claims, uncovered, sources } = facts;
  if (risk.level === "unclassifiable") reasons.push("risk_unclassifiable");
  else if (risk.level !== "low") reasons.push("risk_high");
  if (!risk.modelOk) reasons.push("verifier_unavailable");
  const fixable = [];
  for (const c of claims) if (c.verdict !== "supported") fixable.push(`claim_${c.verdict}:${c.id}`);
  if (uncovered.length) fixable.push(`uncovered_material_sentences:${uncovered.length}`);
  for (const s of sources) if (!s.fetched) fixable.push(`source_unfetched:${s.ref}`);
  reasons.push(...fixable);
  if (risk.level !== "low") return { verdict: "hold", reasons };
  if (!fixable.length) {
    if (!claims.some((c) => c.verdict === "supported") || !sources.some((s) => s.fetched)) {
      return { verdict: "hold", reasons: [...reasons, "no_verifiable_claims"] };
    }
    return { verdict: "approve", reasons };
  }
  if (revision >= maxRevisions) return { verdict: "hold", reasons: [...reasons, "max_revisions_exceeded"] };
  return { verdict: "revise", reasons };
}

export async function runGate({ story, sources = [], mode, deps = {} }) {
  const { store, now: rawNow = () => new Date(), verifierProvider, maxRevisions = 2, modelTimeoutMs = 60_000 } = deps;
  const writerProvider = deps.writerProvider ?? story?.writerProvider;
  if (!MODES.includes(mode)) throw new ModeError(`unknown mode: ${mode}`);
  if (!verifierProvider || !writerProvider) throw new ProviderError("verifierProvider and writerProvider are required");
  if (sameProvider(verifierProvider, writerProvider)) {
    throw new ProviderError("verifier and writer must be different providers");
  }

  // A throwing or invalid clock must hold, never escape as an exception.
  let clockBad = false;
  const now = () => {
    try {
      const d = rawNow();
      if (!(d instanceof Date) || Number.isNaN(d.getTime())) throw new Error("invalid clock");
      return d;
    } catch {
      clockBad = true;
      return new Date(0);
    }
  };

  let state = {};
  let stateError = null;
  try {
    state = (await store.get(STATE_KEY)) ?? {};
  } catch (err) {
    stateError = err;
  }
  if (mode === "shadow") {
    if (stateError) throw new ModeError("cannot read enforcement state; refusing shadow mode");
    if (state.enforcementActivatedAt) {
      throw new ModeError(`enforcement was activated at ${state.enforcementActivatedAt}; shadow mode is closed`);
    }
  }

  const text = storyText(story);
  const record = {
    verdict: "hold",
    mode,
    release: false,
    risk: null,
    claims: [],
    uncovered: [],
    discarded: [],
    sources: [],
    reasons: [],
    contentHash: sha256(text),
    verifierProvider,
    writerProvider,
    revision: story?.revision ?? 0,
    expiresAt: story?.expiresAt ?? null,
    evidenceVia: deps.fetchSource ? "injected" : "guard",
    at: now().toISOString(),
  };
  const finish = (verdict, reasons) => {
    if (clockBad) {
      verdict = "hold";
      reasons = ["verifier_unavailable", "clock_unavailable"];
      record.at = null;
    }
    record.verdict = verdict;
    record.reasons = reasons;
    record.release = mode === "shadow" ? true : isCompleteApproval(record);
    return record;
  };
  const hold = (...reasons) => finish("hold", reasons);

  if (clockBad) return hold("clock_unavailable");

  if (mode !== "shadow") {
    if (stateError) return hold("verifier_unavailable", "state_store_unavailable");
    if (!state.enforcementActivatedAt) {
      try {
        await store.set(STATE_KEY, { ...state, enforcementActivatedAt: now().toISOString() });
      } catch {
        return hold("verifier_unavailable", "state_store_unavailable");
      }
    }
  }

  if (story?.expiresAt !== undefined && story?.expiresAt !== null) {
    const expires = Date.parse(story.expiresAt);
    if (Number.isNaN(expires)) return hold("invalid_expires_at");
    if (now().getTime() > expires) return finish("expired", ["expired"]);
  }

  const problem = storyProblem(story);
  if (problem) return hold(problem);

  let facts;
  try {
    facts = await gather({ story, sources, deps, model: wrapModel(deps.model, modelTimeoutMs) });
  } catch (err) {
    return hold("verifier_unavailable", `dependency_failure:${String(err?.message ?? err).slice(0, 200)}`);
  }
  record.risk = facts.risk;
  record.claims = facts.claims;
  record.uncovered = facts.uncovered;
  record.discarded = facts.discarded;
  record.sources = facts.sources;

  const { verdict, reasons } = decide(facts, { revision: record.revision, maxRevisions });
  if (story?.expiresAt && now().getTime() > Date.parse(story.expiresAt)) return finish("expired", ["expired"]);
  return finish(verdict, reasons);
}
