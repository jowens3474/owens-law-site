import assert from "node:assert/strict";
import { test } from "node:test";
import { FetchGuardError, guardedFetch, isBlockedAddress } from "./fetch-guard.mjs";
import { makeFetch, makeResolve } from "./fakes.mjs";

const PUBLIC = ["93.184.216.34"];
const allowHosts = ["city.example.gov", "*.news.example.org"];
const resolveImpl = makeResolve({
  "city.example.gov": PUBLIC,
  "www.news.example.org": PUBLIC,
  "rebind.news.example.org": ["93.184.216.34", "10.0.0.5"],
  "evil.news.example.org": PUBLIC,
});

async function reason(url, routes = {}, extra = {}) {
  const fetchImpl = makeFetch(routes);
  try {
    await guardedFetch(url, { fetchImpl, resolveImpl, allowHosts, ...extra });
  } catch (err) {
    assert.ok(err instanceof FetchGuardError, `expected FetchGuardError, got ${err}`);
    return { reason: err.reason, calls: fetchImpl.calls };
  }
  assert.fail(`expected ${url} to be rejected`);
}

test("fetches an allowlisted page and returns hash and metadata", async () => {
  const fetchImpl = makeFetch({ "https://city.example.gov/a": { body: "hello" } });
  const r = await guardedFetch("https://city.example.gov/a", {
    fetchImpl,
    resolveImpl,
    allowHosts,
    now: () => new Date("2026-12-12T00:00:00Z"),
  });
  assert.equal(r.text, "hello");
  assert.equal(r.status, 200);
  assert.equal(r.binary, false);
  assert.equal(r.fetchedAt, "2026-12-12T00:00:00.000Z");
  assert.match(r.sha256, /^[0-9a-f]{64}$/);
});

test("source on private address rejected: literal IPs and forms", async () => {
  const hosts = [
    "http://127.0.0.1/x",
    "http://10.1.2.3/x",
    "http://169.254.169.254/latest/meta-data",
    "http://[::1]/x",
    "http://[::ffff:127.0.0.1]/x",
    "http://2130706433/x",
    "http://0x7f000001/x",
    "http://0177.0.0.1/x",
    "http://localhost/x",
    "http://100.64.0.1/x",
    "http://224.0.0.1/x",
    "http://[fe80::1]/x",
    "http://[fc00::1]/x",
  ];
  for (const url of hosts) {
    const r = await reason(url);
    assert.equal(r.reason, "private_address", url);
    assert.deepEqual(r.calls, [], `${url} must not be fetched`);
  }
});

test("source on private address rejected even when allowlisted", async () => {
  const r = await reason("http://127.0.0.1/x", {}, { allowHosts: ["127.0.0.1"] });
  assert.equal(r.reason, "private_address");
});

test("hostname resolving to any private address is rejected (checks every address)", async () => {
  const r = await reason("https://rebind.news.example.org/x");
  assert.equal(r.reason, "private_address");
  assert.deepEqual(r.calls, []);
});

test("source on private address rejected: redirect to private", async () => {
  const r = await reason("https://city.example.gov/a", {
    "https://city.example.gov/a": { status: 302, headers: { location: "http://169.254.169.254/latest" } },
  });
  assert.equal(r.reason, "private_address");
  assert.deepEqual(r.calls, ["https://city.example.gov/a"]);
});

test("redirect to an allowlisted host whose DNS is private is rejected", async () => {
  const r = await reason("https://city.example.gov/a", {
    "https://city.example.gov/a": { status: 301, headers: { location: "https://rebind.news.example.org/y" } },
  });
  assert.equal(r.reason, "private_address");
});

test("non-allowlisted host rejected before any DNS or fetch", async () => {
  let resolved = false;
  const fetchImpl = makeFetch({});
  await assert.rejects(
    guardedFetch("https://example.com/", {
      fetchImpl,
      allowHosts,
      resolveImpl: async () => {
        resolved = true;
        return PUBLIC;
      },
    }),
    (e) => e.reason === "host_not_allowed",
  );
  assert.equal(resolved, false);
  assert.deepEqual(fetchImpl.calls, []);
});

test("empty allowlist allows nothing; wildcard does not match the bare domain", async () => {
  assert.equal((await reason("https://city.example.gov/", {}, { allowHosts: [] })).reason, "host_not_allowed");
  assert.equal((await reason("https://news.example.org/", {}, {})).reason, "host_not_allowed");
});

test("non-http schemes, credentials and odd ports rejected", async () => {
  assert.equal((await reason("file:///etc/passwd")).reason, "bad_scheme");
  assert.equal((await reason("ftp://city.example.gov/x")).reason, "bad_scheme");
  assert.equal((await reason("https://user:pw@city.example.gov/x")).reason, "credentials_in_url");
  assert.equal((await reason("https://city.example.gov:8443/x")).reason, "bad_port");
  assert.equal((await reason("not a url")).reason, "invalid_url");
});

test("follows up to 3 redirects with every hop validated, rejects a fourth", async () => {
  const hop = (n) => `https://city.example.gov/h${n}`;
  const routes = {
    [hop(0)]: { status: 302, headers: { location: hop(1) } },
    [hop(1)]: { status: 302, headers: { location: hop(2) } },
    [hop(2)]: { status: 302, headers: { location: hop(3) } },
    [hop(3)]: { body: "done" },
  };
  const ok = await guardedFetch(hop(0), { fetchImpl: makeFetch(routes), resolveImpl, allowHosts });
  assert.equal(ok.finalUrl, hop(3));
  assert.equal(ok.text, "done");

  routes[hop(3)] = { status: 302, headers: { location: hop(4) } };
  routes[hop(4)] = { body: "too far" };
  assert.equal((await reason(hop(0), routes)).reason, "too_many_redirects");
});

test("bodies over maxBytes rejected (declared and streamed)", async () => {
  const big = "x".repeat(200);
  const declared = await reason(
    "https://city.example.gov/big",
    { "https://city.example.gov/big": { body: big, headers: { "content-length": "200" } } },
    { maxBytes: 100 },
  );
  assert.equal(declared.reason, "too_large");
  const streamed = await reason(
    "https://city.example.gov/big2",
    { "https://city.example.gov/big2": { body: big, headers: { "content-length": "5" } } },
    { maxBytes: 100 },
  );
  assert.equal(streamed.reason, "too_large");
});

test("content types: text and json allowed, pdf flagged binary, others rejected", async () => {
  const routes = {
    "https://city.example.gov/j": { type: "application/json", body: '{"a":1}' },
    "https://city.example.gov/p": { type: "application/pdf", body: "%PDF-1.4 stuff" },
    "https://city.example.gov/i": { type: "image/png", body: "png" },
    "https://city.example.gov/z": { type: "application/zip", body: "zip" },
  };
  const fetchImpl = makeFetch(routes);
  const opts = { fetchImpl, resolveImpl, allowHosts };
  assert.equal((await guardedFetch("https://city.example.gov/j", opts)).text, '{"a":1}');
  const pdf = await guardedFetch("https://city.example.gov/p", opts);
  assert.equal(pdf.binary, true);
  assert.equal(pdf.text, "");
  assert.equal((await reason("https://city.example.gov/i", routes)).reason, "content_type");
  assert.equal((await reason("https://city.example.gov/z", routes)).reason, "content_type");
});

test("timeout and non-2xx and network errors are typed", async () => {
  const slow = () => new Promise(() => {});
  await assert.rejects(
    guardedFetch("https://city.example.gov/s", { fetchImpl: slow, resolveImpl, allowHosts, timeoutMs: 20 }),
    (e) => e.reason === "timeout",
  );
  assert.equal((await reason("https://city.example.gov/e", { "https://city.example.gov/e": { status: 500 } })).reason, "http_status");
  assert.equal((await reason("https://city.example.gov/missing")).reason, "network_error");
  assert.equal((await reason("https://nowhere.news.example.org/")).reason, "dns_failure");
});

test("isBlockedAddress classifies public and reserved addresses", () => {
  for (const a of ["93.184.216.34", "8.8.8.8", "2606:4700:4700::1111"]) assert.equal(isBlockedAddress(a), false, a);
  for (const a of ["0.0.0.0", "172.16.0.1", "192.168.1.1", "198.18.0.1", "255.255.255.255", "::", "::ffff:10.0.0.1", "64:ff9b::7f00:1", "2002:7f00:1::", "garbage"]) {
    assert.equal(isBlockedAddress(a), true, a);
  }
});

test("IPv4-translated ::ffff:0:a.b.c.d is blocked", () => {
  for (const a of ["::ffff:0:7f00:1", "::ffff:0:127.0.0.1", "::ffff:0:10.0.0.1", "[::ffff:0:7f00:1]"]) {
    assert.equal(isBlockedAddress(a), true, a);
  }
});
