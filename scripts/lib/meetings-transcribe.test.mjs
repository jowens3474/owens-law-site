import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { groqBilledSeconds, groqUsage, groqUsageLine, transcribe, transcribeWithGroq } from "./meetings.mjs";

// Real ffmpeg makes the test audio; skipped where ffmpeg is not installed.
let hasFfmpeg = true;
try {
  execFileSync("ffmpeg", ["-version"], { stdio: "ignore" });
  execFileSync("ffprobe", ["-version"], { stdio: "ignore" });
} catch {
  hasFfmpeg = false;
}
function tone(seconds) {
  const p = join(mkdtempSync(join(tmpdir(), "mt-")), "tone.mp3");
  execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "lavfi", "-i", `sine=frequency=440:duration=${seconds}`, "-ac", "1", "-ar", "16000", "-b:a", "48k", p]);
  return p;
}

const realFetch = globalThis.fetch;
const saved = { key: process.env.GROQ_API_KEY, engine: process.env.TRANSCRIBE_ENGINE };
afterEach(() => {
  globalThis.fetch = realFetch;
  for (const [k, v] of [["GROQ_API_KEY", saved.key], ["TRANSCRIBE_ENGINE", saved.engine]]) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
  groqUsage.requests = 0;
  groqUsage.billedSeconds = 0;
});

test("billing: at least 10 seconds per request, whole seconds", () => {
  assert.equal(groqBilledSeconds(3), 10);
  assert.equal(groqBilledSeconds(1200), 1200);
  assert.equal(groqBilledSeconds(61.2), 62);
  assert.equal(groqBilledSeconds(undefined), 10);
});

test("usage line: estimate at the list price, labelled as separate from verification", () => {
  const line = groqUsageLine({ requests: 9, billedSeconds: 3 * 3600 });
  assert.match(line, /9 request\(s\), 10800 s of audio billed, estimated \$0\.120/);
  assert.match(line, /separate from editorial verification/);
  assert.match(line, /Groq bill is authoritative/);
});

test("Groq path: cues offset by chunk, usage counted once per successful request, key only in the auth header", { skip: !hasFfmpeg }, async () => {
  process.env.GROQ_API_KEY = "test-key-not-real";
  const calls = [];
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ segments: [{ start: 0.4, text: " Call to order. " }, { start: 1.2, text: "  " }] }), { status: 200 });
  };
  const cues = await transcribeWithGroq(tone(3));
  assert.deepEqual(cues, [{ t: 0, text: "Call to order." }]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.groq.com/openai/v1/audio/transcriptions");
  assert.equal(calls[0].init.headers.Authorization, "Bearer test-key-not-real");
  assert.equal(calls[0].init.body.get("model"), "whisper-large-v3-turbo");
  assert.deepEqual(groqUsage, { requests: 1, billedSeconds: 10 });
});

test("Groq path: an HTTP error is raised without counting usage, and the error carries no key", { skip: !hasFfmpeg }, async () => {
  process.env.GROQ_API_KEY = "test-key-not-real";
  globalThis.fetch = async () => new Response("invalid_api_key", { status: 401 });
  await assert.rejects(transcribeWithGroq(tone(2)), (e) => /groq HTTP 401/.test(e.message) && !e.message.includes("test-key-not-real"));
  assert.deepEqual(groqUsage, { requests: 0, billedSeconds: 0 });
});

test("unreadable audio is not reported as an empty Groq transcript", async () => {
  process.env.GROQ_API_KEY = "test-key-not-real";
  globalThis.fetch = async () => assert.fail("must not call Groq");
  await assert.rejects(transcribeWithGroq(join(tmpdir(), "does-not-exist.mp3")));
});

test("engine=local never calls Groq, even with a key set", async () => {
  process.env.GROQ_API_KEY = "test-key-not-real";
  process.env.TRANSCRIBE_ENGINE = "local";
  let called = 0;
  globalThis.fetch = async () => {
    called++;
    return new Response("{}", { status: 200 });
  };
  const logs = [];
  // The local engine is python; whether or not it is installed here, Groq must not be used.
  await transcribe(join(tmpdir(), "does-not-exist.mp3"), { log: (m) => logs.push(m) }).catch(() => {});
  assert.equal(called, 0);
  assert.ok(logs.some((l) => /skipping Groq/.test(l)));
});

test("Groq failure falls back to the local engine (attempted), and says why", { skip: !hasFfmpeg }, async () => {
  process.env.GROQ_API_KEY = "test-key-not-real";
  globalThis.fetch = async () => new Response("bad", { status: 400 });
  const logs = [];
  await transcribe(tone(2), { log: (m) => logs.push(m) }).catch(() => {});
  assert.ok(logs.some((l) => /groq failed \(groq HTTP 400/.test(l) && /falling back to local whisper/.test(l)));
});
