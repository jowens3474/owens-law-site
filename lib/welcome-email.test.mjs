import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { subscribe } from "./subscribe-flow.ts";
import { getContactStatus, sendEmailStatus } from "./resend.ts";
import {
  buildWelcomeEmail,
  welcomeIdempotencyKey,
  WELCOME_FROM,
  WELCOME_SUBJECT,
} from "./welcome-email.ts";

const EMAIL = "Reader.Person@Example.com";
const ENV = { apiKey: "re_test_key", audienceId: "aud_123" };
const SECRET_BODY = "SECRET-ERROR-BODY-xyz";

const deps = {
  lookupStatus: getContactStatus,
  sendWelcome: (to) => {
    const { from, subject, html, text } = buildWelcomeEmail();
    return sendEmailStatus({ from, to, subject, html, text }, welcomeIdempotencyKey(to));
  },
};

const realFetch = globalThis.fetch;
const realError = console.error;
const realLog = console.log;
let calls;
let logs;

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

// handlers: { lookup, post, emails }, each a () => Response or a function that throws.
function mockFetch(handlers) {
  globalThis.fetch = async (url, init = {}) => {
    const method = init.method ?? "GET";
    calls.push({ url: String(url), method, init });
    if (String(url).endsWith("/emails")) return handlers.emails();
    if (method === "POST") return handlers.post();
    return handlers.lookup();
  };
}

const emailCalls = () => calls.filter((c) => c.url.endsWith("/emails"));
const postCalls = () => calls.filter((c) => c.method === "POST" && !c.url.endsWith("/emails"));

beforeEach(() => {
  process.env.RESEND_API_KEY = ENV.apiKey;
  calls = [];
  logs = [];
  console.error = (...a) => logs.push(a.join(" "));
  console.log = (...a) => logs.push(a.join(" "));
});

afterEach(() => {
  globalThis.fetch = realFetch;
  console.error = realError;
  console.log = realLog;
});

function assertCleanLogs() {
  const all = logs.join("\n");
  assert.ok(!all.includes("example.com"), "log has email address");
  assert.ok(!all.toLowerCase().includes("reader.person"), "log has email address");
  assert.ok(!all.includes(SECRET_BODY), "log has error body");
}

test("new contact: welcome sent exactly once with from, subject, idempotency key", async () => {
  mockFetch({
    lookup: () => json(404, { message: "not found" }),
    post: () => json(200, { id: "c1" }),
    emails: () => json(200, { id: "e1" }),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(emailCalls().length, 1);
  const sent = emailCalls()[0];
  const body = JSON.parse(sent.init.body);
  assert.equal(body.from, WELCOME_FROM);
  assert.equal(body.subject, WELCOME_SUBJECT);
  assert.equal(body.to, EMAIL);
  assert.equal("reply_to" in body, false);
  const key = sent.init.headers["Idempotency-Key"];
  assert.match(key, /^welcome-[0-9a-f]{64}$/);
  assert.ok(!key.toLowerCase().includes("example"));
  assert.equal(key, welcomeIdempotencyKey(" reader.person@example.com "));
  assert.equal(postCalls().length, 1);
  assert.deepEqual(JSON.parse(postCalls()[0].init.body), { email: EMAIL, unsubscribed: false });
});

test("existing contact (lookup 200): no welcome, signup ok", async () => {
  mockFetch({
    lookup: () => json(200, { id: "c1" }),
    post: () => json(200, { id: "c1" }),
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(emailCalls().length, 0);
});

test("POST says already exists: no welcome, ok", async () => {
  mockFetch({
    lookup: () => json(404, {}),
    post: () => json(409, { message: "Contact already exists." }),
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(emailCalls().length, 0);
});

test("add failure: no welcome, 502", async () => {
  mockFetch({
    lookup: () => json(404, {}),
    post: () => json(500, { message: "boom" }),
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.equal(r.status, 502);
  assert.deepEqual(r.body, { error: "Couldn't complete signup right now. Try again shortly." });
  assert.equal(emailCalls().length, 0);
});

test("POST throws: 502, no welcome", async () => {
  mockFetch({
    lookup: () => json(404, {}),
    post: () => {
      throw new Error("network down");
    },
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.equal(r.status, 502);
  assert.equal(emailCalls().length, 0);
});

test("lookup 500: no welcome, POST still made, ok", async () => {
  mockFetch({
    lookup: () => json(500, {}),
    post: () => json(200, { id: "c1" }),
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(postCalls().length, 1);
  assert.equal(emailCalls().length, 0);
});

test("lookup throws: no welcome, POST still made, ok", async () => {
  mockFetch({
    lookup: () => {
      throw new Error("lookup down");
    },
    post: () => json(200, { id: "c1" }),
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(postCalls().length, 1);
  assert.equal(emailCalls().length, 0);
});

test("welcome returns 500: signup still ok, logs status only", async () => {
  mockFetch({
    lookup: () => json(404, {}),
    post: () => json(200, { id: "c1" }),
    emails: () => json(500, { message: SECRET_BODY }),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(emailCalls().length, 1);
  assert.deepEqual(logs, ["[subscribe] welcome email HTTP 500"]);
  assertCleanLogs();
});

test("welcome throws: signup still ok, logs have no address or body", async () => {
  mockFetch({
    lookup: () => json(404, {}),
    post: () => json(200, { id: "c1" }),
    emails: () => {
      throw new Error(`failed for ${EMAIL} ${SECRET_BODY}`);
    },
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(logs.length, 1);
  assertCleanLogs();
});

test("existing responses preserved: 400 invalid email, 503 not configured", async () => {
  mockFetch({
    lookup: () => json(404, {}),
    post: () => json(200, {}),
    emails: () => json(200, {}),
  });
  for (const bad of [undefined, 42, "", "nope", "a@b"]) {
    const r = await subscribe(bad, ENV, deps);
    assert.deepEqual(r, { status: 400, body: { error: "Enter a valid email address." } });
  }
  for (const env of [{}, { apiKey: "k" }, { audienceId: "a" }]) {
    const r = await subscribe(EMAIL, env, deps);
    assert.deepEqual(r, {
      status: 503,
      body: { error: "Newsletter signup is not configured yet." },
    });
  }
  assert.equal(calls.length, 0);
});

test("welcome content: subject, contacts line, tagged links, no banned claims", () => {
  const { html, text, subject, from } = buildWelcomeEmail();
  assert.equal(subject, WELCOME_SUBJECT);
  assert.equal(from, "The Jackson Wire <brief@thejacksonwire.com>");
  for (const part of [html, text]) {
    assert.ok(
      part.includes(
        `Add brief@thejacksonwire.com to your contacts so it doesn${part === html ? "&#39;" : "'"}t land in spam.`,
      ),
    );
    assert.ok(part.includes("Every Morning Dispatch includes an unsubscribe link at the bottom."));
    assert.ok(!/lookup/i.test(part), "no lookup claim");
    assert.ok(part.includes("sent on days we publish new stories"));
    assert.ok(part.includes("The Morning Dispatch"));
    assert.ok(!/midnight|overnight|daily|every day|6 a\.m|morning delivery|reply|RESEND_UNSUBSCRIBE_URL|<img/i.test(part));
    assert.ok(!/[–—]/.test(part), "no em or en dashes");
    for (const path of ["/", "/trash-pickup", "/boil-water-notices"]) {
      const url = `https://www.thejacksonwire.com${path}?utm_source=newsletter&utm_medium=email&utm_campaign=welcome`;
      assert.ok(part.includes(url.replace(/&/g, part === html ? "&amp;" : "&")), `${path} link`);
    }
    assert.equal((part.match(/utm_campaign=welcome/g) ?? []).length, 3);
  }
  assert.ok(!html.includes("src="));
});
