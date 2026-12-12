#!/usr/bin/env node
// Read-only newsletter delivery check. Lists the last 30 days of Resend
// broadcasts and the audience's contact count, and prints delivered / opened /
// clicked for each broadcast. It only issues GET requests.
//
// Env:
//   RESEND_API_KEY      required to run; without it the script prints what it
//                       would request and exits 0 (outcome skipped_unconfigured)
//   RESEND_AUDIENCE_ID  optional; the audience whose contacts are counted
//   DAYS                look-back window in days, default 30
//
// The per-broadcast counters are read from whatever the broadcast object
// carries (stats.delivered, delivered, ...). A counter the API does not return
// prints as "n/a", never as 0.

import { realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { reportOutcome } from "./lib/run-outcome.mjs";

const BASE = "https://api.resend.com";
const DAY_MS = 24 * 60 * 60 * 1000;

/** The GET requests this script makes, for the dry description. */
export function plannedRequests({ audienceId } = {}) {
  const reqs = [`GET ${BASE}/broadcasts`, `GET ${BASE}/broadcasts/{id}  (for each broadcast sent in the window)`];
  if (audienceId) reqs.push(`GET ${BASE}/audiences/${audienceId}/contacts`);
  return reqs;
}

const pick = (obj, names) => {
  for (const n of names) {
    const v = obj?.stats?.[n] ?? obj?.[n];
    if (typeof v === "number") return v;
  }
  return null;
};

/** Pure: one broadcast object -> { id, name, sentAt, status, delivered, opened, clicked }. */
export function summarizeBroadcast(b) {
  return {
    id: b.id,
    name: b.name || b.subject || "(unnamed)",
    status: b.status || "unknown",
    sentAt: b.sent_at || b.scheduled_at || b.created_at || null,
    delivered: pick(b, ["delivered", "delivered_count"]),
    opened: pick(b, ["opened", "opened_count", "opens"]),
    clicked: pick(b, ["clicked", "clicked_count", "clicks"]),
  };
}

/** Pure: keep broadcasts whose date falls inside the window, newest first. */
export function inWindow(broadcasts, nowMs, days) {
  const since = nowMs - days * DAY_MS;
  return broadcasts
    .filter((b) => {
      const t = Date.parse(b.sent_at || b.created_at || "");
      return Number.isFinite(t) && t >= since;
    })
    .sort((a, b) => Date.parse(b.sent_at || b.created_at) - Date.parse(a.sent_at || a.created_at));
}

const n = (v) => (v === null ? "n/a" : String(v));

export function formatRow(s) {
  return `${(s.sentAt || "unknown date").slice(0, 10)} | ${s.status} | delivered ${n(s.delivered)} | opened ${n(s.opened)} | clicked ${n(s.clicked)} | ${s.name} (${s.id})`;
}

async function get(fetchImpl, apiKey, path) {
  const res = await fetchImpl(`${BASE}${path}`, { method: "GET", headers: { Authorization: `Bearer ${apiKey}` } });
  const text = await res.text();
  if (!res.ok) throw new Error(`Resend GET ${path} HTTP ${res.status}: ${text.slice(0, 200)}`);
  return text ? JSON.parse(text) : {};
}

/**
 * Run the check. Returns { outcome, exitCode, rows, contacts }. All I/O is
 * injected so tests never touch the network.
 */
export async function run({ env = process.env, fetchImpl = fetch, out = console.log, now = Date.now(), report = reportOutcome } = {}) {
  const apiKey = env.RESEND_API_KEY;
  const audienceId = env.RESEND_AUDIENCE_ID;
  const days = Math.max(1, Number(env.DAYS) || 30);
  if (!apiKey) {
    out("RESEND_API_KEY is not set. With a key this script would request:");
    for (const r of plannedRequests({ audienceId })) out(`  ${r}`);
    const exitCode = report("skipped_unconfigured", { desk: "Newsletter delivery check", reason: "RESEND_API_KEY missing" });
    return { outcome: "skipped_unconfigured", exitCode, rows: [], contacts: null };
  }

  const list = await get(fetchImpl, apiKey, "/broadcasts");
  const recent = inWindow(list.data || [], now, days);
  const rows = [];
  for (const b of recent) {
    let full = b;
    try {
      full = { ...b, ...(await get(fetchImpl, apiKey, `/broadcasts/${encodeURIComponent(b.id)}`)) };
    } catch (e) {
      out(`could not read broadcast ${b.id}: ${e.message}`);
    }
    rows.push(summarizeBroadcast(full));
  }
  out(`Broadcasts in the last ${days} days: ${rows.length}`);
  for (const r of rows) out(formatRow(r));

  let contacts = null;
  if (audienceId) {
    const c = await get(fetchImpl, apiKey, `/audiences/${encodeURIComponent(audienceId)}/contacts`);
    const data = c.data || [];
    contacts = { total: data.length, subscribed: data.filter((x) => !x.unsubscribed).length, hasMore: Boolean(c.has_more) };
    out(`Audience contacts: ${contacts.total}${contacts.hasMore ? "+ (more pages not read)" : ""}, subscribed ${contacts.subscribed}`);
  } else {
    out("RESEND_AUDIENCE_ID is not set; contact count skipped.");
  }

  // A read-only report sends and publishes nothing.
  const outcome = "nothing_to_do";
  const exitCode = report(outcome, { desk: "Newsletter delivery check", broadcasts: rows.length, contacts: contacts?.total ?? null });
  return { outcome, exitCode, rows, contacts };
}

function isEntryPoint() {
  if (!process.argv[1]) return false;
  try {
    return realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url));
  } catch {
    return true;
  }
}

if (isEntryPoint()) {
  run()
    .then((r) => {
      process.exitCode = r.exitCode;
    })
    .catch((err) => {
      console.error("[newsletter-check] FAILED:", err?.message || err);
      process.exit(1);
    });
}
