// Run with: node --test scripts/lib/sales-tax.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickReports, fetchListing, listReports } from "./sales-tax.mjs";

// Shape the DOR listing page links reports in: anchors to stats_divMMYY.pdf,
// optionally with a numeric suffix or "revised" in the name.
const HTML = `
<ul>
  <li><a href="/media/1/stats_div0826_0.pdf">August 2026</a></li>
  <li><a href="/media/2/stats_div0726.pdf">July 2026</a></li>
  <li><a href="/media/3/stats_div0726_revised 08-20-26.pdf">July 2026 revised</a></li>
  <li><a href="https://www.dor.ms.gov/media/4/stats_div0626_1.pdf">June 2026</a></li>
  <li><a href="/media/5/stats_div1326.pdf">not a month</a></li>
  <li><a href="/media/6/other.pdf">other</a></li>
</ul>`;

test("pickReports: one link per month, newest first, revised wins", () => {
  const r = pickReports(HTML);
  assert.deepEqual(r.map((x) => x.month), ["2026-08", "2026-07", "2026-06"]);
  assert.equal(r[0].url, "https://www.dor.ms.gov/media/1/stats_div0826_0.pdf");
  assert.equal(r[1].revised, true);
  assert.equal(r[2].url, "https://www.dor.ms.gov/media/4/stats_div0626_1.pdf");
});

const resp = (status, body, headers = {}) => new Response(body, { status, headers });
const noSleep = { sleep: async () => {}, backoffMs: 0 };

test("fetchListing: 403 is retried once, then fails with diagnostics", async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    return resp(403, "<html>Access Denied. Reference #18.abc</html>", { server: "AkamaiGHost", "x-reference-error": "18.abc", "content-type": "text/html" });
  };
  await assert.rejects(fetchListing({ fetchImpl, ...noSleep }), (e) => {
    assert.match(e.message, /HTTP 403/);
    assert.match(e.message, /attempt 2\/2/);
    assert.match(e.message, /AkamaiGHost/);
    assert.match(e.message, /x-reference-error/);
    assert.match(e.message, /Access Denied/);
    assert.ok(!/content-type/.test(e.message));
    return true;
  });
  assert.equal(calls, 2);
});

test("fetchListing: a transient 403 followed by 200 succeeds", async () => {
  const seq = [resp(403, "no"), resp(200, HTML)];
  const html = await fetchListing({ fetchImpl: async () => seq.shift(), ...noSleep });
  assert.equal(pickReports(html).length, 3);
});

test("fetchListing: a thrown network error is retried then reported", async () => {
  let calls = 0;
  const fetchImpl = async () => {
    calls++;
    throw new Error("socket hang up");
  };
  await assert.rejects(fetchListing({ fetchImpl, ...noSleep }), /request failed \(attempt 2\/2\): socket hang up/);
  assert.equal(calls, 2);
});

test("listReports parses a 200 page", async () => {
  const r = await listReports({ fetchImpl: async () => resp(200, HTML), ...noSleep });
  assert.equal(r[0].month, "2026-08");
});

// --- 403 fallback: probe the direct file URLs ---------------------------------
const FILES = "https://www.dor.ms.gov/sites/default/files/statistics/";
const processed = { month: "2026-10", url: FILES + "stats_div1026.pdf" };
// Fake DOR: the listing answers listing, files answer from a map (else 404).
const fakeDor = (listing, files = {}, calls = []) => async (url, init = {}) => {
  calls.push(`${init.method || "GET"} ${url}`);
  if (!url.startsWith(FILES)) return resp(listing, "x");
  const f = files[url.slice(FILES.length)];
  return resp(typeof f === "number" ? f : f ? 200 : 404, "");
};

test("listReports: listing 403 + next month on _0 returns that URL", async () => {
  const logs = [];
  const fetchImpl = fakeDor(403, { "stats_div1126_0.pdf": true, "stats_div1026.pdf": true });
  const r = await listReports({ fetchImpl, processed, log: (m) => logs.push(m), ...noSleep });
  assert.deepEqual(r, [
    { month: "2026-11", url: FILES + "stats_div1126_0.pdf", revised: false },
    { month: "2026-10", url: FILES + "stats_div1026.pdf", revised: false },
  ]);
  assert.ok(logs.some((m) => /blocked/.test(m)));
});

test("listReports: listing 403 + next month all 404 is not-posted, no throw", async () => {
  const logs = [];
  const fetchImpl = fakeDor(403, { "stats_div1026.pdf": true });
  const r = await listReports({ fetchImpl, processed, log: (m) => logs.push(m), ...noSleep });
  assert.deepEqual(r.map((x) => x.month), ["2026-10"]);
  assert.ok(logs.includes("listing blocked (403); next report November 2026 not posted yet"));
});

test("listReports: listing 403 + file probe 403 throws with the status", async () => {
  const fetchImpl = fakeDor(403, { "stats_div1126.pdf": 403 });
  await assert.rejects(listReports({ fetchImpl, processed, ...noSleep }), /file probe HTTP 403/);
});

test("listReports: listing 500 throws and never probes", async () => {
  const calls = [];
  await assert.rejects(listReports({ fetchImpl: fakeDor(500, {}, calls), processed, ...noSleep }), /HTTP 500/);
  assert.ok(calls.every((c) => !c.includes("/statistics/")));
});

test("listReports: listing 200 never probes", async () => {
  const calls = [];
  const fetchImpl = async (url) => (calls.push(url), resp(200, HTML));
  await listReports({ fetchImpl, processed, ...noSleep });
  assert.equal(calls.length, 1);
});

test("listReports: probe falls back to GET when HEAD is 405", async () => {
  const calls = [];
  const fetchImpl = async (url, init = {}) => {
    calls.push(init.method);
    if (!url.startsWith(FILES)) return resp(403, "x");
    if (init.method === "HEAD") return resp(405, "");
    return resp(url.endsWith("stats_div1126_1.pdf") ? 200 : 404, "");
  };
  const r = await listReports({ fetchImpl, processed, ...noSleep });
  assert.equal(r[0].url, FILES + "stats_div1126_1.pdf");
  assert.ok(calls.includes("GET"));
});

test("listReports: revised processed url is returned unchanged and its plain file is never requested", async () => {
  const calls = [];
  const revisedUrl = FILES + "stats_div1026%20revised%20112026.pdf";
  const fetchImpl = fakeDor(403, { "stats_div1026.pdf": true, "stats_div1126.pdf": true }, calls);
  const r = await listReports({ fetchImpl, processed: { month: "2026-10", url: revisedUrl, revised: true }, ...noSleep });
  assert.deepEqual(r[1], { month: "2026-10", url: revisedUrl, revised: true });
  assert.ok(calls.every((c) => !c.includes("stats_div1026")));
});

test("listReports: a fetch that throws during a probe rethrows", async () => {
  const fetchImpl = async (url) => {
    if (!url.startsWith(FILES)) return resp(403, "x");
    throw new Error("socket hang up");
  };
  await assert.rejects(listReports({ fetchImpl, processed, ...noSleep }), /socket hang up/);
});
