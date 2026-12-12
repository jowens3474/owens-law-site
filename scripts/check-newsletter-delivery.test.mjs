// Run with: node --test scripts/check-newsletter-delivery.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { run, summarizeBroadcast, inWindow } from "./check-newsletter-delivery.mjs";

const NOW = Date.parse("2026-12-12T12:00:00Z");
const json = (data, status = 200) => new Response(JSON.stringify(data), { status });

function fakeFetch(routes) {
  const calls = [];
  const fn = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method, auth: init.headers?.Authorization });
    const path = String(url).replace("https://api.resend.com", "");
    if (!(path in routes)) return json({ message: "not found" }, 404);
    return json(routes[path]);
  };
  fn.calls = calls;
  return fn;
}

test("no key: prints the planned requests, exits 0 as skipped_unconfigured, no fetch", async () => {
  const lines = [];
  const reports = [];
  const fetchImpl = fakeFetch({});
  const r = await run({
    env: { RESEND_AUDIENCE_ID: "aud1" },
    fetchImpl,
    out: (l) => lines.push(l),
    report: (o, d) => (reports.push([o, d]), 0),
  });
  assert.equal(r.outcome, "skipped_unconfigured");
  assert.equal(r.exitCode, 0);
  assert.equal(fetchImpl.calls.length, 0);
  assert.ok(lines.some((l) => l.includes("GET https://api.resend.com/broadcasts")));
  assert.ok(lines.some((l) => l.includes("/audiences/aud1/contacts")));
  assert.equal(reports[0][0], "skipped_unconfigured");
});

test("with a key: GET-only, 30-day window, per-broadcast counts and contact count", async () => {
  const fetchImpl = fakeFetch({
    "/broadcasts": {
      data: [
        { id: "b1", name: "Digest Dec 11", status: "sent", sent_at: "2026-12-11T11:00:00Z" },
        { id: "b0", name: "Too old", status: "sent", sent_at: "2026-10-01T11:00:00Z" },
      ],
    },
    "/broadcasts/b1": { id: "b1", stats: { delivered: 100, opened: 40, clicked: 7 } },
    "/audiences/aud1/contacts": { data: [{ unsubscribed: false }, { unsubscribed: false }, { unsubscribed: true }] },
  });
  const lines = [];
  const r = await run({ env: { RESEND_API_KEY: "k", RESEND_AUDIENCE_ID: "aud1" }, fetchImpl, out: (l) => lines.push(l), now: NOW, report: () => 0 });
  assert.equal(r.rows.length, 1);
  assert.deepEqual([r.rows[0].delivered, r.rows[0].opened, r.rows[0].clicked], [100, 40, 7]);
  assert.deepEqual(r.contacts, { total: 3, subscribed: 2, hasMore: false });
  assert.ok(fetchImpl.calls.every((c) => c.method === "GET" && c.auth === "Bearer k"));
  assert.ok(lines.some((l) => l.includes("delivered 100 | opened 40 | clicked 7")));
});

test("missing counters print n/a, not 0", () => {
  const s = summarizeBroadcast({ id: "x", name: "N", status: "sent" });
  assert.equal(s.delivered, null);
});

test("inWindow drops old and undated broadcasts, newest first", () => {
  const got = inWindow(
    [
      { id: "a", sent_at: "2026-12-01T00:00:00Z" },
      { id: "b", sent_at: "2026-12-10T00:00:00Z" },
      { id: "c", sent_at: "2026-01-01T00:00:00Z" },
      { id: "d" },
    ],
    NOW,
    30,
  );
  assert.deepEqual(got.map((x) => x.id), ["b", "a"]);
});

test("an API error propagates (not masked)", async () => {
  await assert.rejects(run({ env: { RESEND_API_KEY: "k" }, fetchImpl: fakeFetch({}), out: () => {}, now: NOW, report: () => 0 }), /HTTP 404/);
});
