// Run with: node --test lib/resend.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { upsertContact } from "./resend.ts";

process.env.RESEND_API_KEY = "test-key";
const AUD = "aud_1";

/**
 * Fake Resend: `contacts` maps email -> {unsubscribed}. POST behaves as an
 * UPSERT (overwrites unsubscribed). `getStatus` forces the GET status.
 * Returns the recorded request list.
 */
function fakeResend(contacts, { getStatus } = {}) {
  const calls = [];
  globalThis.fetch = async (url, init = {}) => {
    const method = init.method || "GET";
    const body = init.body ? JSON.parse(init.body) : {};
    calls.push({ method, url: String(url), body });
    const json = (status, data) => new Response(JSON.stringify(data), { status });
    if (method === "POST") {
      contacts.set(body.email, { unsubscribed: !!body.unsubscribed });
      return json(200, { id: "c1" });
    }
    if (method === "PATCH") {
      const email = decodeURIComponent(String(url).split("/").pop());
      Object.assign(contacts.get(email), body);
      return json(200, { id: "c1" });
    }
    if (getStatus) return json(getStatus, { message: "boom" });
    const email = decodeURIComponent(String(url).split("/").pop());
    return contacts.has(email) ? json(200, { email, ...contacts.get(email) }) : json(404, { message: "not found" });
  };
  return calls;
}
const lead = { unsubscribed: true, first_name: "A" };
const writes = (calls) => calls.filter((c) => c.method !== "GET");

test("createOnly: an absent contact is created with exactly one POST, unsubscribed", async () => {
  const contacts = new Map();
  const calls = fakeResend(contacts);
  assert.equal(await upsertContact(AUD, "new@x.com", lead, { createOnly: true }), true);
  assert.equal(contacts.get("new@x.com").unsubscribed, true);
  assert.equal(writes(calls).length, 1);
  assert.equal(writes(calls)[0].method, "POST");
  assert.equal(writes(calls)[0].body.unsubscribed, true);
});

test("createOnly: an existing active member stays active and no write is issued", async () => {
  const contacts = new Map([["m@x.com", { unsubscribed: false }]]);
  const calls = fakeResend(contacts);
  assert.equal(await upsertContact(AUD, "m@x.com", lead, { createOnly: true }), true);
  assert.equal(contacts.get("m@x.com").unsubscribed, false);
  assert.deepEqual(writes(calls), []);
});

test("createOnly: an existing lead is untouched and no write is issued", async () => {
  const contacts = new Map([["l@x.com", { unsubscribed: true }]]);
  const calls = fakeResend(contacts);
  assert.equal(await upsertContact(AUD, "l@x.com", lead, { createOnly: true }), true);
  assert.deepEqual(contacts.get("l@x.com"), { unsubscribed: true });
  assert.deepEqual(writes(calls), []);
});

test("createOnly: a lookup error writes nothing and reports failure", async () => {
  for (const status of [500, 429, 401]) {
    const contacts = new Map([["m@x.com", { unsubscribed: false }]]);
    const calls = fakeResend(contacts, { getStatus: status });
    assert.equal(await upsertContact(AUD, "m@x.com", lead, { createOnly: true }), false);
    assert.equal(contacts.get("m@x.com").unsubscribed, false);
    assert.deepEqual(writes(calls), []);
  }
});

test("webhook-style activation still flips an existing lead to active", async () => {
  const contacts = new Map([["l@x.com", { unsubscribed: true }]]);
  fakeResend(contacts);
  assert.equal(await upsertContact(AUD, "l@x.com", { unsubscribed: false }), true);
  assert.equal(contacts.get("l@x.com").unsubscribed, false);
});

test("webhook-style activation creates a new active contact", async () => {
  const contacts = new Map();
  fakeResend(contacts);
  assert.equal(await upsertContact(AUD, "n@x.com", { unsubscribed: false }), true);
  assert.equal(contacts.get("n@x.com").unsubscribed, false);
});
