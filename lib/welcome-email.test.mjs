import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
  sendWelcome: (to, audienceId, signal) => {
    const { from, subject, html, text } = buildWelcomeEmail();
    return sendEmailStatus(
      { from, to, subject, html, text },
      welcomeIdempotencyKey(audienceId, to),
      signal,
    );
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
  // Node 22 writes a MODULE_TYPELESS_PACKAGE_JSON warning to stderr through console.error;
  // it is not a log from the signup code, so keep it out of the captured logs.
  console.error = (...a) => {
    const line = a.join(" ");
    if (!line.startsWith("(node:")) logs.push(line);
  };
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
  assert.equal(key, welcomeIdempotencyKey(ENV.audienceId, " reader.person@example.com "));
  assert.equal(
    key,
    "welcome-" + createHash("sha256").update("aud_123:reader.person@example.com").digest("hex"),
  );
  assert.ok(key.length <= 256);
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

test("lookup 500: one welcome (lookup is a hint), POST still made, ok", async () => {
  mockFetch({
    lookup: () => json(500, {}),
    post: () => json(200, { id: "c1" }),
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(postCalls().length, 1);
  assert.equal(emailCalls().length, 1);
});

test("lookup throws: one welcome (lookup is a hint), POST still made, ok", async () => {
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
  assert.equal(emailCalls().length, 1);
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

test("duplicate create errors (409, 422/400 saying already exists, text match): no welcome, signup ok", async () => {
  for (const [status, message] of [
    [409, "whatever"],
    [422, "Contact already exists in audience"],
    [400, "This contact already exists"],
    [500, "Contact already a contact"],
  ]) {
    calls = [];
    logs = [];
    mockFetch({
      lookup: () => json(500, {}),
      post: () => json(status, { message }),
      emails: () => json(200, {}),
    });
    const r = await subscribe(EMAIL, ENV, deps);
    assert.deepEqual(r, { status: 200, body: { ok: true } }, `status ${status}`);
    assert.equal(emailCalls().length, 0);
    assert.ok(logs.some((l) => l.startsWith(`[subscribe] welcome skipped: ${status}`)));
    assertCleanLogs();
  }
});

test("422 audience does not exist is a failure: 502, no welcome", async () => {
  mockFetch({
    lookup: () => json(404, {}),
    post: () => json(422, { message: "Audience does not exist" }),
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.equal(r.status, 502);
  assert.equal(emailCalls().length, 0);
});

test("create 200 without an id: no welcome, signup ok, logged", async () => {
  mockFetch({
    lookup: () => json(404, {}),
    post: () => json(200, {}),
    emails: () => json(200, {}),
  });
  const r = await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(r, { status: 200, body: { ok: true } });
  assert.equal(emailCalls().length, 0);
  assert.ok(logs.some((l) => l.startsWith("[subscribe] welcome skipped: 200")));
});

test("lookup 500 and lookup throw, create 200 with id: exactly one welcome each, status logged", async () => {
  const cases = [
    [() => json(500, {}), "inconclusive: 500"],
    [
      () => {
        throw new Error(`down ${EMAIL}`);
      },
      "inconclusive: threw",
    ],
  ];
  for (const [lookup, expected] of cases) {
    calls = [];
    logs = [];
    mockFetch({
      lookup,
      post: () => json(200, { object: "contact", id: "c9" }),
      emails: () => json(200, { id: "e9" }),
    });
    const r = await subscribe(EMAIL, ENV, deps);
    assert.deepEqual(r, { status: 200, body: { ok: true } });
    assert.equal(emailCalls().length, 1);
    assert.equal(
      emailCalls()[0].init.headers["Idempotency-Key"],
      welcomeIdempotencyKey(ENV.audienceId, EMAIL),
    );
    assert.ok(logs.some((l) => l.includes(expected)), expected);
    assertCleanLogs();
  }
});

test("existing contact (lookup 200) logs status and reason, no address", async () => {
  mockFetch({
    lookup: () => json(200, { id: "c1" }),
    post: () => json(200, { id: "c1" }),
    emails: () => json(200, {}),
  });
  await subscribe(EMAIL, ENV, deps);
  assert.deepEqual(logs, ["[subscribe] welcome skipped: 200 existing contact"]);
  assertCleanLogs();
});

test("welcome failure (500, throw, timeout) never fails the signup; logs carry status, no address", async () => {
  const cases = [
    [() => json(500, { message: SECRET_BODY }), "HTTP 500"],
    [
      () => {
        throw new Error(`boom ${EMAIL} ${SECRET_BODY}`);
      },
      "threw",
    ],
    [() => new Promise(() => {}), "timeout"],
  ];
  for (const [emails, expected] of cases) {
    calls = [];
    logs = [];
    mockFetch({
      lookup: () => json(404, {}),
      post: () => json(200, { id: "c1" }),
      emails,
    });
    const r = await subscribe(EMAIL, { ...ENV, welcomeTimeoutMs: 50 }, deps);
    assert.deepEqual(r, { status: 200, body: { ok: true } }, expected);
    assert.equal(emailCalls().length, 1);
    assert.equal(logs.length, 1);
    assert.ok(logs[0].includes(expected), logs[0]);
    assertCleanLogs();
  }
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
