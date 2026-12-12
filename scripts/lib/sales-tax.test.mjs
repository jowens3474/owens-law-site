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
