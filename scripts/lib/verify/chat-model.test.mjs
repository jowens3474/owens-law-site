import assert from "node:assert/strict";
import { test } from "node:test";
import { createChatModel, parseJsonObject } from "./chat-model.mjs";

const reply = (content, usage = { prompt_tokens: 100, completion_tokens: 20 }) =>
  new Response(JSON.stringify({ choices: [{ message: { content } }], usage }), { status: 200, headers: { "content-type": "application/json" } });

function fakeFetch(responses) {
  const calls = [];
  const impl = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    const next = responses.shift();
    if (next instanceof Error) throw next;
    return typeof next === "function" ? next() : next;
  };
  impl.calls = calls;
  return impl;
}

test("sends a JSON-mode chat request and returns the parsed object", async () => {
  const fetchImpl = fakeFetch([reply('{"claims":[]}')]);
  const model = createChatModel({ apiKey: "k", fetchImpl, sleep: async () => {} });
  assert.deepEqual(await model({ role: "verifier", system: "S", user: "U", json: true }), { claims: [] });
  const { url, init, body } = fetchImpl.calls[0];
  assert.equal(url, "https://api.groq.com/openai/v1/chat/completions");
  assert.equal(init.headers.authorization, "Bearer k");
  assert.equal(body.model, "openai/gpt-oss-120b");
  assert.equal(body.temperature, 0);
  assert.deepEqual(body.response_format, { type: "json_object" });
  assert.deepEqual(body.messages, [
    { role: "system", content: "S" },
    { role: "user", content: "U" },
  ]);
});

test("counts tokens and estimates cost at the listed price", async () => {
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([reply("{}"), reply("{}")]), sleep: async () => {} });
  await model({ json: true });
  await model({ json: true });
  assert.deepEqual(model.usage, { calls: 2, failures: 0, retries: 0, promptTokens: 200, completionTokens: 40 });
  assert.ok(Math.abs(model.estimateUsd() - (200 * 0.33 + 40 * 0.71) / 1e6) < 1e-12);
  assert.equal(createChatModel({ apiKey: "k", model: "other" }).estimateUsd(), null);
});

test("retries 429 using retry-after, then succeeds", async () => {
  const waits = [];
  const limited = () => new Response("", { status: 429, headers: { "retry-after": "3" } });
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([limited, reply('{"ok":true}')]), sleep: async (ms) => waits.push(ms) });
  assert.deepEqual(await model({ json: true }), { ok: true });
  assert.deepEqual(waits, [3000]);
  assert.equal(model.usage.retries, 1);
});

test("gives up after maxAttempts and counts a failure", async () => {
  const down = () => new Response("", { status: 503 });
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([down, down, down]), sleep: async () => {}, maxAttempts: 3 });
  await assert.rejects(model({ json: true }), /verifier HTTP 503/);
  assert.equal(model.usage.failures, 1);
});

test("stops when the time budget would be exceeded", async () => {
  let t = 0;
  const limited = () => new Response("", { status: 429, headers: { "retry-after": "60" } });
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([limited]), now: () => t, deadline: 30_000, sleep: async (ms) => (t += ms) });
  await assert.rejects(model({ json: true }), /time budget exhausted/);
});

test("a client error is not retried and never echoes the key", async () => {
  const bad = () => new Response("invalid api key k-secret", { status: 401 });
  const model = createChatModel({ apiKey: "k-secret", fetchImpl: fakeFetch([bad]), sleep: async () => {} });
  const err = await model({ json: true }).catch((e) => e);
  assert.match(err.message, /verifier HTTP 401/);
  assert.doesNotMatch(err.message, /k-secret/);
});

test("network errors are retried, then reported by name only", async () => {
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([new TypeError("fetch failed k"), new TypeError("x")]), sleep: async () => {}, maxAttempts: 2 });
  const err = await model({ json: true }).catch((e) => e);
  assert.equal(err.message, "verifier request failed (TypeError)");
});

test("parseJsonObject accepts fenced JSON and rejects non-objects", () => {
  assert.deepEqual(parseJsonObject('```json\n{"a":1}\n```'), { a: 1 });
  assert.throws(() => parseJsonObject("[1,2]"), /not a JSON object/);
  assert.throws(() => parseJsonObject(""), /empty/);
  assert.throws(() => parseJsonObject("no json here"), /not a JSON object/);
});

test("a missing key fails at construction", () => {
  assert.throws(() => createChatModel({}), /key is missing/);
});
