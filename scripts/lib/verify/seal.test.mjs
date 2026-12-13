import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { createFileStore } from "./file-store.mjs";
import { open, seal } from "./seal.mjs";

const pair = () =>
  generateKeyPairSync("rsa", {
    modulusLength: 2048,
    publicKeyEncoding: { type: "spki", format: "pem" },
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
  });
const { publicKey, privateKey } = pair();

test("seal and open round-trip; the sealed form hides the content", () => {
  const value = { story: "Council approves $1.5 million", n: 3, nested: { ok: true } };
  const sealed = seal(value, publicKey);
  assert.deepEqual(open(sealed, privateKey), value);
  assert.ok(!JSON.stringify(sealed).includes("Council"));
  assert.notEqual(seal(value, publicKey).data, sealed.data, "a fresh key and IV each time");
});

test("tampering, a wrong key, or an unknown format fails", () => {
  const sealed = seal({ a: 1 }, publicKey);
  const flipped = Buffer.from(sealed.data, "base64");
  flipped[0] ^= 1;
  assert.throws(() => open({ ...sealed, data: flipped.toString("base64") }, privateKey));
  assert.throws(() => open(sealed, pair().privateKey));
  assert.throws(() => open({ ...sealed, v: 2 }, privateKey), /unknown sealed record format/);
});

test("file store: get, set and compare-and-set with absent-key semantics", async () => {
  const store = createFileStore(join(mkdtempSync(join(tmpdir(), "fs-store-")), "sub", "state.json"));
  assert.equal(await store.get("k"), undefined);
  assert.equal(await store.compareAndSet("k", undefined, { a: 1 }), true);
  assert.equal(await store.compareAndSet("k", undefined, { a: 2 }), false);
  assert.equal(await store.compareAndSet("k", { a: 1 }, { a: 3 }), true);
  await store.set("j", 5);
  assert.deepEqual(await store.get("k"), { a: 3 });
  assert.equal(await store.get("j"), 5);
});
