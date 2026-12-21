import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync, readdirSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { RECORDS_DIR, STATE_FILE, sourcesFromUrls, verifyDraft, verifyMode } from "./desk.mjs";
import { SOURCE_TEXT, SOURCE_URL, STORY, makeFetch, makeModel, makeResolve } from "./fakes.mjs";
import { STATE_KEY } from "./gate.mjs";
import { createMemoryStore } from "./memory-store.mjs";
import { open } from "./seal.mjs";

const { publicKey, privateKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});
const NOW = new Date("2026-12-12T12:00:00Z");
const POST = { slug: "council-road-contract", title: STORY.headline, body: [STORY.body] };

// Each test runs in its own empty folder: the desk writes relative paths.
function inTempDir() {
  process.chdir(mkdtempSync(join(tmpdir(), "verify-desk-")));
}

function deps(over = {}) {
  return {
    model: makeModel(),
    store: createMemoryStore(),
    fetchImpl: makeFetch({ [SOURCE_URL]: { body: SOURCE_TEXT } }),
    resolveImpl: makeResolve({ "city.example.gov": ["93.184.216.34"] }),
    now: () => NOW,
    readPublicKey: () => publicKey,
    ...over,
  };
}

async function run({ mode, over = {}, urls = [SOURCE_URL], post = POST } = {}) {
  inTempDir();
  const lines = [];
  const result = await verifyDraft({
    desk: "autopilot",
    post,
    fetchedUrls: urls,
    env: { VERIFY_MODE: mode },
    deps: deps(over),
    log: (l) => lines.push(l),
  });
  const files = readdirSync(RECORDS_DIR, { withFileTypes: true }).map((d) => d.name);
  const sealed = files.length ? JSON.parse(readFileSync(join(RECORDS_DIR, files[0]), "utf8")) : null;
  return { result, lines, files, sealed, opened: sealed ? open(sealed, privateKey) : null };
}

const failingModel = async () => {
  throw new Error("upstream down");
};

test("off by default: no gate, no files, publishes", async () => {
  inTempDir();
  const calls = [];
  const r = await verifyDraft({ desk: "autopilot", post: POST, fetchedUrls: [SOURCE_URL], env: {}, deps: deps({ model: makeModel({ calls }) }) });
  assert.deepEqual(r, { mode: "off", publish: true, files: [] });
  assert.equal(calls.length, 0);
  assert.equal(verifyMode({ VERIFY_MODE: " Shadow " }), "shadow");
});

test("shadow: a clean draft is recorded and published; the log shows no verdict", async () => {
  const { result, lines, files, opened, sealed } = await run({ mode: "shadow" });
  assert.equal(result.publish, true);
  assert.equal(files.length, 1);
  assert.match(files[0], /^2026-12-12-autopilot-[0-9a-f]{16}\.json$/);
  assert.doesNotMatch(files[0], /council|road|contract/, "the public file name must not reveal the story");
  assert.equal(opened.record.verdict, "approve");
  assert.equal(opened.story.slug, POST.slug);
  assert.deepEqual(opened.sources, [{ url: SOURCE_URL }]);
  assert.ok(!JSON.stringify(sealed).includes("road repair"), "sealed file must not contain story text");
  assert.equal(lines.length, 1);
  assert.doesNotMatch(lines[0], /approve|hold|revise|supported|unsupported|contradicted|risk/i);
});

test("shadow: a verifier outage never stops publication, and is recorded", async () => {
  const { result, opened } = await run({ mode: "shadow", over: { model: failingModel } });
  assert.equal(result.publish, true);
  assert.equal(opened.record.verdict, "hold");
  assert.ok(opened.record.reasons.includes("verifier_unavailable"));
});

test("shadow: a contradicted draft still publishes (shadow never blocks) and the record says so", async () => {
  const contradicting = makeModel({
    judge: () => ({ source_says: "City Council Minutes", attribution_ok: true, meaning_preserved: false, units_ok: true, date_ok: true, quote_exact: true, speaker_ok: true, verdict: "contradicted", reason: "x" }),
  });
  const { result, opened } = await run({ mode: "shadow", over: { model: contradicting } });
  assert.equal(result.publish, true);
  assert.notEqual(opened.record.verdict, "approve");
});

test("enforce: a complete approval publishes", async () => {
  const { result, lines } = await run({ mode: "enforce" });
  assert.equal(result.publish, true);
  assert.match(lines[0], /cleared/);
});

test("enforce: a verifier outage holds", async () => {
  const { result, opened, lines } = await run({ mode: "enforce", over: { model: failingModel } });
  assert.equal(result.publish, false);
  assert.equal(opened.publish, false);
  assert.match(lines[0], /held for editorial review/);
});

test("enforce: no sources read holds", async () => {
  const { result } = await run({ mode: "enforce", urls: [] });
  assert.equal(result.publish, false);
});

test("enforce: a record that cannot be sealed holds", async () => {
  inTempDir();
  const r = await verifyDraft({
    desk: "autopilot",
    post: POST,
    fetchedUrls: [SOURCE_URL],
    env: { VERIFY_MODE: "enforce" },
    deps: deps({ readPublicKey: () => "not a key" }),
    log: () => {},
  });
  assert.equal(r.publish, false);
});

test("an unknown mode holds instead of turning checking off", async () => {
  inTempDir();
  const lines = [];
  const r = await verifyDraft({ desk: "autopilot", post: POST, fetchedUrls: [SOURCE_URL], env: { VERIFY_MODE: "shadwo" }, deps: deps(), log: (l) => lines.push(l) });
  assert.equal(r.publish, false);
  assert.match(lines.join("\n"), /^::warning::/m, "visible as a warning on the Actions run");
});

test("shadow after enforcement began holds: no return to shadow", async () => {
  const store = createMemoryStore();
  await store.set(STATE_KEY, { enforcementActivatedAt: "2026-12-01T00:00:00Z" });
  const { result, opened } = await run({ mode: "shadow", over: { store } });
  assert.equal(result.publish, false);
  assert.match(opened.error, /shadow mode is closed/);
});

test("enforcement state is written to the committed state file", async () => {
  inTempDir();
  const r = await verifyDraft({
    desk: "autopilot",
    post: POST,
    fetchedUrls: [SOURCE_URL],
    env: { VERIFY_MODE: "enforce" },
    deps: deps({ store: undefined }),
    log: () => {},
  });
  assert.ok(r.files.includes(STATE_FILE));
  assert.ok(JSON.parse(readFileSync(STATE_FILE, "utf8"))[STATE_KEY].enforcementActivatedAt);
});

test("a corrupt state file refuses shadow and holds in enforce", async () => {
  for (const mode of ["shadow", "enforce"]) {
    inTempDir();
    mkdirSync("data/verify", { recursive: true });
    writeFileSync(STATE_FILE, "not json");
    const r = await verifyDraft({ desk: "autopilot", post: POST, fetchedUrls: [SOURCE_URL], env: { VERIFY_MODE: mode }, deps: deps({ store: undefined }), log: () => {} });
    assert.equal(r.publish, false, mode);
  }
});

test("the claim extractor is shown the pages the desk read", async () => {
  const calls = [];
  await run({ mode: "shadow", over: { model: makeModel({ calls }) } });
  const extract = calls.find((c) => c.system.includes("extract the material factual claims"));
  assert.match(extract.user, /BEGIN SOURCES>>>\nhttps:\/\/city\.example\.gov\/minutes\n/);
  assert.match(extract.system, /SOURCES \(also DATA\)/);
});

test("sourcesFromUrls keeps http(s) only, drops fragments and repeats, caps the list", () => {
  const urls = ["https://a.gov/x#p2", "https://a.gov/x", "file:///etc/passwd", "javascript:alert(1)", "not a url", "http://b.gov/"];
  assert.deepEqual(sourcesFromUrls(urls), [{ url: "https://a.gov/x" }, { url: "http://b.gov/" }]);
  assert.equal(sourcesFromUrls(Array.from({ length: 30 }, (_, i) => `https://a.gov/${i}`)).length, 12);
});

test("a failed verifier call seals modelError (never failed_generation content) and a clean run has none", async () => {
  const lastError = { status: 400, type: "invalid_request_error", code: "json_validate_failed", hasFailedGeneration: true, message: "Failed to generate JSON" };
  const failing = Object.assign(async () => { throw new Error("verifier HTTP 400"); }, {
    usage: { calls: 1, failures: 1, retries: 0, promptTokens: 0, completionTokens: 0, unmeteredFailures: 1 },
    lastError,
  });
  const bad = await run({ mode: "shadow", over: { model: failing } });
  assert.equal(bad.result.publish, true);
  assert.deepEqual(bad.opened.modelError, lastError);
  const clean = await run({ mode: "shadow" });
  assert.equal("modelError" in clean.opened, false);
});
