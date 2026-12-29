// Connects the verification gate to a desk (autopilot, morning brief).
//
// VERIFY_MODE (set in the desk's workflow):
//   off      (default) the gate does not run.
//   shadow   the gate runs on every finished draft and records its verdict, but
//            never stops publication. Any failure is recorded, never thrown.
//   enforce  the draft is published only if the gate's record is a complete
//            approval (verified claims, low risk). Anything else, including a
//            verifier outage or an unsealable record, holds the draft.
// Any other value holds every draft: a typo must not turn checking off.
//
// Each run writes one sealed record to data/verify/records/ (see seal.mjs).
// The record holds the draft, the sources the desk read, and the gate's
// findings; it is readable only with the private key on the publisher's Mac.
// What reaches the public run log is limited to counts and cost, never a
// verdict or a claim.
import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { pushBriefWithRetry } from "../push-brief-retry.mjs";
import { createChatModel, DEFAULT_VERIFY_MODEL } from "./chat-model.mjs";
import { createFileStore } from "./file-store.mjs";
import { runGate } from "./gate.mjs";
import { seal } from "./seal.mjs";

export const RECORDS_DIR = "data/verify/records";
export const STATE_FILE = "data/verify/state.json";
export const PUBLIC_KEY_FILE = "data/verify/records-key.pub.pem";
export const WRITER_PROVIDER = "deepseek";
export const VERIFIER_PROVIDER = "groq";
export const MAX_SOURCES = 12;
const DEFAULT_BUDGET_MS = 15 * 60_000;

// The pages the desk actually read, as the gate's source list: http(s) only,
// de-duplicated, at most MAX_SOURCES.
export function sourcesFromUrls(urls) {
  const seen = new Set();
  const out = [];
  for (const raw of urls ?? []) {
    let u;
    try {
      u = new URL(String(raw));
    } catch {
      continue;
    }
    if (u.protocol !== "https:" && u.protocol !== "http:") continue;
    u.hash = "";
    const key = u.toString();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ url: key });
    if (out.length >= MAX_SOURCES) break;
  }
  return out;
}

export function verifyMode(env = process.env) {
  const m = String(env.VERIFY_MODE ?? "").trim().toLowerCase();
  return m === "" ? "off" : m;
}

const slugPart = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").slice(0, 80) || "story";

// post: { slug, title, seoTitle?, dek?, body: string[] }
// Returns { mode, publish, files } where files are paths to add to the commit.
export async function verifyDraft({ desk, post, fetchedUrls, env = process.env, deps = {}, log = console.log }) {
  const mode = verifyMode(env);
  if (mode === "off") return { mode, publish: true, files: [] };
  const now = deps.now ?? (() => new Date());
  const startedAt = now().toISOString();
  const files = [];
  if (mode !== "shadow" && mode !== "enforce") {
    // A GitHub Actions warning, so a typo that stops publication is visible on the run.
    log(`::warning::[verify] unknown VERIFY_MODE "${slugPart(mode).slice(0, 20)}"; holding the draft.`);
    return { mode, publish: false, files };
  }

  const sources = sourcesFromUrls(fetchedUrls);
  const budgetMs = Number(env.VERIFY_TIME_BUDGET_MS) > 0 ? Number(env.VERIFY_TIME_BUDGET_MS) : DEFAULT_BUDGET_MS;
  const modelId = env.VERIFY_MODEL || DEFAULT_VERIFY_MODEL;
  let model = null;
  let record = null;
  let error = null;
  let closedShadow = false;
  try {
    model =
      deps.model ??
      createChatModel({ apiKey: env.GROQ_API_KEY, model: modelId, deadline: Date.now() + budgetMs });
    const story = {
      title: post.title,
      ...(post.seoTitle ? { seoTitle: post.seoTitle } : {}),
      ...(post.dek ? { dek: post.dek } : {}),
      body: post.body,
      writerProvider: WRITER_PROVIDER,
    };
    record = await runGate({
      story,
      sources,
      mode,
      deps: {
        model,
        verifierProvider: VERIFIER_PROVIDER,
        store: deps.store ?? createFileStore(STATE_FILE),
        allowHosts: [...new Set(sources.map((s) => new URL(s.url).hostname.toLowerCase()))],
        modelTimeoutMs: 5 * 60_000,
        fetchImpl: deps.fetchImpl,
        resolveImpl: deps.resolveImpl,
        now: deps.now,
      },
    });
  } catch (err) {
    error = String(err?.message ?? err).slice(0, 300);
    // Shadow mode after enforcement began is refused by the gate; that refusal
    // must hold the draft, or switching back to shadow would turn checking off.
    if (err?.name === "ModeError") closedShadow = true;
  }

  let publish = mode === "shadow" && !closedShadow ? true : record?.release === true && error === null;
  const usage = model?.usage ?? null;
  const estUsd = typeof model?.estimateUsd === "function" ? model.estimateUsd() : null;
  const full = {
    v: 1,
    desk,
    slug: post.slug,
    mode,
    publish,
    startedAt,
    finishedAt: now().toISOString(),
    verifierModel: model?.modelId ?? modelId,
    story: post,
    sources,
    record,
    error,
    // Why the last verifier call failed (status, error type and code, whether
    // the provider returned failed_generation, a redacted message). Never the
    // failed_generation content. Absent when no call failed.
    ...(usage?.failures > 0 && model?.lastError ? { modelError: model.lastError } : {}),
    usage,
    estUsd,
  };

  // The file name carries a hash of the slug, not the slug, so the public repo
  // does not reveal the topic of a draft that was held. The slug is inside the
  // sealed record.
  const slugId = createHash("sha256").update(String(post.slug ?? "")).digest("hex").slice(0, 16);
  const file = `${RECORDS_DIR}/${startedAt.slice(0, 10)}-${slugPart(desk)}-${slugId}.json`;
  try {
    const pem = (deps.readPublicKey ?? (() => readFileSync(PUBLIC_KEY_FILE, "utf8")))();
    mkdirSync(RECORDS_DIR, { recursive: true });
    writeFileSync(file, `${JSON.stringify(seal(full, pem))}\n`);
    files.push(file);
  } catch (err) {
    log(`[verify] could not seal the record (${err?.code ?? "error"}).`);
    // Without a record nobody can review the decision, so enforcement holds.
    if (mode === "enforce") publish = false;
  }
  if (existsSync(STATE_FILE)) files.push(STATE_FILE);

  const claims = Array.isArray(record?.claims) ? record.claims.length : 0;
  const cost = estUsd === null ? "unknown" : `$${estUsd.toFixed(4)}`;
  const calls = usage ? `${usage.calls} model calls (${usage.failures} failed)` : "no model calls";
  if (mode === "shadow") {
    log(`[verify] shadow check recorded: ${claims} claims, ${sources.length} sources, ${calls}, est. ${cost}.`);
  } else {
    log(`[verify] ${publish ? "cleared" : "held for editorial review"}: ${claims} claims, ${sources.length} sources, ${calls}, est. ${cost}.`);
  }
  return { mode, publish, files };
}

// Commit and push only the verification files of a held draft. The story is
// not written, so lib/posts.ts is untouched and social hand-off does nothing.
export function commitHeld({ files, label }) {
  if (!files.length) return;
  execSync(`git add ${files.map((f) => JSON.stringify(f)).join(" ")}`, { stdio: "inherit" });
  const commitMsg = `Verification: held a ${label} draft for editorial review`;
  execSync("git commit -F -", { input: commitMsg, stdio: ["pipe", "inherit", "inherit"] });
  // No story to splice: a rejected push only carries these files to the new main.
  pushBriefWithRetry({ label: "verify", files, commitMsg });
}
