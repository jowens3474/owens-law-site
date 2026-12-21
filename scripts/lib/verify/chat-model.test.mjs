import assert from "node:assert/strict";
import { test } from "node:test";
import { SAFE_IDENT, createChatModel, parseJsonObject, sanitizeMessage } from "./chat-model.mjs";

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
  assert.deepEqual(model.usage, { calls: 2, failures: 0, retries: 0, promptTokens: 200, completionTokens: 40, unmeteredFailures: 0 });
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

const errorReply = (body, status = 400) => new Response(typeof body === "string" ? body : JSON.stringify(body), { status });

test("a 400 records the provider error code, type, status and sanitized message", async () => {
  const body = { error: { message: "Failed to generate JSON", type: "invalid_request_error", code: "json_validate_failed", failed_generation: "{secret" } };
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply(body), errorReply(body)]), sleep: async () => {} });
  const err = await model({ json: true }).catch((e) => e);
  assert.equal(err.message, "verifier HTTP 400");
  assert.equal(err.status, 400);
  assert.equal(err.code, "json_validate_failed");
  assert.deepEqual(model.lastError, { status: 400, type: "invalid_request_error", code: "json_validate_failed", hasFailedGeneration: true, message: "Failed to generate JSON" });
});

test("an unparseable error body leaves the code undefined", async () => {
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply("<html>nope</html>")]), sleep: async () => {} });
  await model({ json: true }).catch(() => {});
  assert.equal(model.lastError.status, 400);
  assert.equal(model.lastError.code, undefined);
});

test("a malformed error code is dropped", async () => {
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply({ error: { code: "Bad Code! org_01abc" } })]), sleep: async () => {} });
  await model({ json: true }).catch(() => {});
  assert.equal(model.lastError.code, undefined);
});

const CANARY = "CANARY_STORY_TEXT_Mayor_Smith_said";

test("Groq's exact 400 shape (no code) records status, type and message", async () => {
  const body = { error: { message: "Invalid request:   bad\nparameter", type: "invalid_request_error" } };
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply(body)]), sleep: async () => {} });
  const err = await model({ json: true }).catch((e) => e);
  assert.equal(err.message, "verifier HTTP 400");
  assert.deepEqual(model.lastError, { status: 400, type: "invalid_request_error", code: undefined, hasFailedGeneration: false, message: "Invalid request: bad parameter" });
});

test("failed_generation content is never stored, only its presence", async () => {
  const body = { error: { message: "Failed to generate JSON", type: "invalid_request_error", code: "json_validate_failed", failed_generation: CANARY } };
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply(body), errorReply(body)]), sleep: async () => {} });
  const err = await model({ json: true }).catch((e) => e);
  assert.equal(model.lastError.code, "json_validate_failed");
  assert.equal(model.lastError.hasFailedGeneration, true);
  assert.equal(err.hasFailedGeneration, true);
  const everything = JSON.stringify([model.lastError, { ...err }, err.message, err.providerMessage]);
  assert.doesNotMatch(everything, new RegExp(CANARY));
  const empty = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply({ error: { failed_generation: "" } })]), sleep: async () => {} });
  await empty({ json: true }).catch(() => {});
  assert.equal(empty.lastError.hasFailedGeneration, false);
});

test("messages are redacted of ids, emails and tokens, and truncated", () => {
  const out = sanitizeMessage("org_01ABCdef123 and proj_9x req_abc user_77 mail a.b@example.com key gsk_AbC123xyz sk-proj-abc_DEF " + "A".repeat(40));
  assert.equal(out, "<id> and <id> <id> <id> mail <email> key <token> <token> <token>");
  assert.equal(sanitizeMessage("word ".repeat(200)).length, 300);
  assert.equal(sanitizeMessage(42), undefined);
});

test("a redacted message reaches lastError", async () => {
  const body = { error: { message: "org_01ABCdef123 sent to bob@example.com with gsk_secretvalue123", type: "invalid_request_error" } };
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply(body)]), sleep: async () => {} });
  await model({ json: true }).catch(() => {});
  assert.equal(model.lastError.message, "<id> sent to <email> with <token>");
});

test("type and code share one pattern: uppercase allowed, spaces and long values dropped", async () => {
  assert.ok(SAFE_IDENT.test("Invalid_Request.v2-x"));
  assert.ok(!SAFE_IDENT.test("a".repeat(65)));
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply({ error: { type: "Bad Type", code: "Mixed_Case" } })]), sleep: async () => {} });
  await model({ json: true }).catch(() => {});
  assert.equal(model.lastError.type, undefined);
  assert.equal(model.lastError.code, "Mixed_Case");
});

test("a failed call is counted as unmetered, not as zero tokens", async () => {
  const model = createChatModel({ apiKey: "k", fetchImpl: fakeFetch([errorReply({ error: { type: "invalid_request_error" } }), reply("not json"), reply('{"a":1}')]), sleep: async () => {} });
  await model({ json: true }).catch(() => {});
  assert.equal(model.usage.failures, 1);
  assert.equal(model.usage.unmeteredFailures, 1);
  assert.equal(model.usage.promptTokens, 0);
  await model({ json: true }).catch(() => {});
  assert.equal(model.usage.failures, 2);
  assert.equal(model.usage.unmeteredFailures, 1, "a reply that reported tokens is metered");
  assert.equal(model.usage.promptTokens, 100);
  await model({ json: true });
  assert.equal(model.usage.unmeteredFailures, 1);
});

test("a json_validate_failed 400 retries once without response_format and returns the object", async () => {
  const body = { error: { message: "Failed to generate JSON", type: "invalid_request_error", code: "json_validate_failed", failed_generation: "CANARY_RAW_OUTPUT" } };
  const fetchImpl = fakeFetch([errorReply(body), reply('Here: {"claims":[]}')]);
  const model = createChatModel({ apiKey: "k", fetchImpl, sleep: async () => {} });
  assert.deepEqual(await model({ system: "S", user: "U", json: true }), { claims: [] });
  assert.equal(fetchImpl.calls.length, 2);
  assert.deepEqual(fetchImpl.calls[0].body.response_format, { type: "json_object" });
  assert.equal("response_format" in fetchImpl.calls[1].body, false);
  assert.equal(model.usage.retries, 1);
  assert.equal(model.usage.failures, 0);
  assert.equal(JSON.stringify(model.lastError ?? {}).includes("CANARY_RAW_OUTPUT"), false);
});

test("a failed fallback throws the 400 with its code and tries only once more", async () => {
  const body = { error: { type: "invalid_request_error", code: "json_validate_failed", failed_generation: "CANARY_RAW_OUTPUT" } };
  const fetchImpl = fakeFetch([errorReply(body), errorReply(body), reply("{}")]);
  const model = createChatModel({ apiKey: "k", fetchImpl, sleep: async () => {} });
  await model({ json: true }).catch(() => {});
  assert.equal(fetchImpl.calls.length, 2);
  assert.equal(model.lastError.code, "json_validate_failed");
  assert.equal(model.lastError.hasFailedGeneration, true);
  assert.equal(JSON.stringify(model.lastError).includes("CANARY_RAW_OUTPUT"), false);
});

test("a 400 with any other code does not retry", async () => {
  const fetchImpl = fakeFetch([errorReply({ error: { message: "bad param", type: "invalid_request_error" } }), reply("{}")]);
  const model = createChatModel({ apiKey: "k", fetchImpl, sleep: async () => {} });
  await model({ json: true }).catch(() => {});
  assert.equal(fetchImpl.calls.length, 1);
  assert.equal(model.usage.retries, 0);
  assert.equal(model.lastError.type, "invalid_request_error");
  assert.equal(model.lastError.message, "bad param");
});

test("a gpt-oss request is the failing shape plus a token cap and low reasoning effort", async () => {
  const fetchImpl = fakeFetch([reply("{}"), reply("{}")]);
  const model = createChatModel({ apiKey: "k", fetchImpl, sleep: async () => {} });
  await model({ system: "S", user: "U", json: true });
  assert.deepEqual(fetchImpl.calls[0].body, {
    model: "openai/gpt-oss-120b",
    temperature: 0,
    max_completion_tokens: 8192,
    reasoning_effort: "low",
    messages: [
      { role: "system", content: "S" },
      { role: "user", content: "U" },
    ],
    response_format: { type: "json_object" },
  });
  const other = fakeFetch([reply("{}")]);
  await createChatModel({ apiKey: "k", model: "other/model", fetchImpl: other, sleep: async () => {} })({ json: true });
  assert.equal("reasoning_effort" in other.calls[0].body, false);
  assert.equal(other.calls[0].body.max_completion_tokens, 8192);
});
