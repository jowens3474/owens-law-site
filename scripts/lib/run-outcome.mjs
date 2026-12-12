// One vocabulary for how a desk run ended, so a job that skipped all its work
// does not look the same as one that did it.
//
//   published | sent | nothing_to_do | skipped_unconfigured | held | failed
//
// reportOutcome prints a machine-readable `RUN_OUTCOME {json}` line (read by
// scripts/status-report.mjs), appends a line to $GITHUB_STEP_SUMMARY, sets the
// step output `outcome` via $GITHUB_OUTPUT, and returns the exit code: 1 for
// "failed", 0 otherwise. "skipped_unconfigured" stays exit 0 (production
// workflows that skip for missing secrets must not turn red) but emits a
// ::warning:: annotation, so the run is visibly not a plain success.

import { appendFileSync } from "node:fs";

export const OUTCOMES = ["published", "sent", "nothing_to_do", "skipped_unconfigured", "held", "failed"];

/** Exit code policy for an outcome. */
export function exitCodeFor(outcome) {
  return outcome === "failed" ? 1 : 0;
}

// Workflow commands are parsed from stdout lines; keep free text from adding one.
const oneLine = (s) => String(s ?? "").replace(/\s+/g, " ").trim();
const escapeProp = (s) => oneLine(s).replace(/%/g, "%25").replace(/:/g, "%3A").replace(/,/g, "%2C");
const escapeData = (s) => oneLine(s).replace(/%/g, "%25");

/**
 * @param {string} outcome one of OUTCOMES
 * @param {string|object} [detail] a message, or { desk, reason, ...counts }
 * @param {{env?: object, out?: (line:string)=>void, append?: (file:string, text:string)=>void}} [io]
 * @returns {number} the process exit code to use
 */
export function reportOutcome(outcome, detail = {}, io = {}) {
  const env = io.env ?? process.env;
  const out = io.out ?? ((line) => console.log(line));
  const append = io.append ?? ((file, text) => appendFileSync(file, text));
  if (!OUTCOMES.includes(outcome)) {
    throw new Error(`unknown outcome "${outcome}"; expected one of ${OUTCOMES.join(", ")}`);
  }
  const info = typeof detail === "string" ? { message: detail } : { ...detail };
  const payload = { outcome, ...info };
  out(`RUN_OUTCOME ${JSON.stringify(payload)}`);

  const label = oneLine(info.desk || env.GITHUB_WORKFLOW || "run");
  const why = oneLine(info.reason || info.message || "");
  if (outcome === "skipped_unconfigured") {
    out(`::warning title=${escapeProp(`${label}: skipped_unconfigured`)}::${escapeData(`${label} did no work: ${why || "not configured"}. Outcome: skipped_unconfigured.`)}`);
  } else if (outcome === "failed") {
    out(`::error title=${escapeProp(`${label}: failed`)}::${escapeData(why || "run failed")}`);
  }

  if (env.GITHUB_STEP_SUMMARY) {
    const mark = outcome === "skipped_unconfigured" ? "SKIPPED (not configured)" : outcome;
    append(env.GITHUB_STEP_SUMMARY, `**${label}: ${mark}**${why ? ` - ${why}` : ""}\n`);
  }
  if (env.GITHUB_OUTPUT) {
    append(env.GITHUB_OUTPUT, `outcome=${outcome}\n`);
  }
  return exitCodeFor(outcome);
}
