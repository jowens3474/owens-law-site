import assert from "node:assert/strict";
import { test } from "node:test";
import { StaleFencingTokenError, performEffect } from "./effects.mjs";
import { createMemoryStore } from "./memory-store.mjs";

const never = async () => {
  throw new Error("lookup must not be called");
};

function counter(result = { id: 1 }) {
  const fn = async () => {
    fn.count++;
    return result;
  };
  fn.count = 0;
  return fn;
}

test("duplicate delivery executes once", async () => {
  const store = createMemoryStore();
  const execute = counter({ sent: true });
  const first = await performEffect({ store, key: "email:42", fencingToken: 1, lookup: never, execute });
  assert.equal(first.status, "executed");
  const second = await performEffect({ store, key: "email:42", fencingToken: 1, lookup: never, execute });
  assert.equal(second.status, "done");
  assert.deepEqual(second.result, { sent: true });
  assert.equal(second.executed, false);
  assert.equal(execute.count, 1);
});

test("crash after execute but before recording (lost acknowledgment): lookup=done does not re-execute", async () => {
  const base = createMemoryStore();
  let crash = true;
  const store = {
    get: (k) => base.get(k),
    set: (k, v) => base.set(k, v),
    compareAndSet: async (k, e, n) => {
      if (crash && n?.state === "done") {
        crash = false;
        throw new Error("process died before recording completion");
      }
      return base.compareAndSet(k, e, n);
    },
  };
  const execute = counter({ id: "msg-1" });
  await assert.rejects(performEffect({ store, key: "post:7", fencingToken: 1, lookup: never, execute }), /died/);
  assert.equal(execute.count, 1);

  const retry = await performEffect({
    store,
    key: "post:7",
    fencingToken: 1,
    leaseMs: 0, // crashed owner's lease treated as expired (default is now 5 minutes)
    lookup: async () => ({ status: "done", result: { id: "msg-1" } }),
    execute,
  });
  assert.equal(retry.status, "done");
  assert.deepEqual(retry.result, { id: "msg-1" });
  assert.equal(execute.count, 1);
  // The completion is now recorded: a third delivery needs no lookup at all.
  assert.equal((await performEffect({ store, key: "post:7", fencingToken: 1, lookup: never, execute })).status, "done");
});

test("existing intent with lookup=absent executes", async () => {
  const base = createMemoryStore();
  let crash = true;
  const store = {
    get: (k) => base.get(k),
    set: (k, v) => base.set(k, v),
    compareAndSet: async (k, e, n) => {
      if (crash && n?.state === "done") {
        crash = false;
        throw new Error("died");
      }
      return base.compareAndSet(k, e, n);
    },
  };
  const execute = counter();
  await assert.rejects(performEffect({ store, key: "k", fencingToken: 1, lookup: never, execute }));
  const r = await performEffect({ store, key: "k", fencingToken: 1, leaseMs: 0, lookup: async () => "absent", execute });
  assert.equal(r.status, "executed");
  assert.equal(execute.count, 2);
});

test("lookup=unknown holds and does not execute; so does a throwing lookup", async () => {
  for (const lookup of [async () => "unknown", async () => ({ status: "unknown" }), async () => { throw new Error("api down"); }, async () => "garbage"]) {
    const base = createMemoryStore();
    await base.set("effect:k", { state: "intent", owner: "dead-worker", fencingToken: 1, startedAt: 0 });
    const execute = counter();
    const r = await performEffect({ store: base, key: "k", fencingToken: 1, lookup, execute });
    assert.deepEqual({ status: r.status }, { status: "held_unknown" });
    assert.equal(execute.count, 0);
  }
});

test("stale worker rejected by fencing token, before execute", async () => {
  const store = createMemoryStore();
  await performEffect({ store, key: "job", fencingToken: 9, lookup: never, execute: counter() });
  const execute = counter();
  await assert.rejects(performEffect({ store, key: "job", fencingToken: 8, lookup: never, execute }), StaleFencingTokenError);
  assert.equal(execute.count, 0);
  const newer = await performEffect({ store, key: "job", fencingToken: 10, lookup: never, execute });
  assert.equal(newer.status, "done");
});

test("two concurrent callers with the same key produce one execution", async () => {
  const store = createMemoryStore();
  let release;
  const gate = new Promise((r) => (release = r));
  const execute = counter({ ok: 1 });
  const slow = async () => {
    await gate;
    return execute();
  };
  const a = performEffect({ store, key: "c", fencingToken: 1, lookup: never, execute: slow });
  const b = performEffect({ store, key: "c", fencingToken: 1, lookup: never, execute: slow });
  setTimeout(release, 15);
  const [ra, rb] = await Promise.all([a, b]);
  assert.equal(execute.count, 1);
  assert.deepEqual([ra.executed, rb.executed].sort(), [false, true]);
  assert.deepEqual(ra.result, rb.result);
});

test("two processes sharing a store: compare-and-set plus lease gives one execution", async () => {
  const base = createMemoryStore();
  const procA = { get: base.get, set: base.set, compareAndSet: base.compareAndSet };
  const procB = { get: base.get, set: base.set, compareAndSet: base.compareAndSet };
  let release;
  const gate = new Promise((r) => (release = r));
  const execute = counter();
  const slow = async () => {
    await gate;
    return execute();
  };
  const args = { key: "x", fencingToken: 1, leaseMs: 60_000, lookup: async () => "absent", execute: slow };
  const a = performEffect({ store: procA, ...args });
  const b = performEffect({ store: procB, ...args });
  setTimeout(release, 15);
  const results = await Promise.all([a, b]);
  assert.equal(execute.count, 1);
  assert.deepEqual(results.map((r) => r.status).sort(), ["executed", "in_progress"]);
});

test("a failed execute leaves the intent so a retry consults lookup", async () => {
  const store = createMemoryStore();
  await assert.rejects(
    performEffect({ store, key: "f", fencingToken: 1, lookup: never, execute: async () => { throw new Error("api 500"); } }),
    /api 500/,
  );
  const execute = counter();
  const r = await performEffect({ store, key: "f", fencingToken: 1, leaseMs: 0, lookup: async () => "unknown", execute });
  assert.equal(r.status, "held_unknown");
  assert.equal(execute.count, 0);
});

test("default lease: a second process during a live lease gets in_progress and does not execute", async () => {
  const base = createMemoryStore();
  const wrap = () => ({ get: base.get, set: base.set, compareAndSet: base.compareAndSet });
  let runs = 0;
  let release;
  const hold = new Promise((r) => (release = r));
  const slow = async () => {
    runs++;
    await hold;
  };
  const a = performEffect({ store: wrap(), key: "lease", fencingToken: 1, lookup: async () => "absent", execute: slow });
  await new Promise((r) => setTimeout(r, 5));
  const b = await performEffect({ store: wrap(), key: "lease", fencingToken: 2, lookup: async () => "absent", execute: slow });
  assert.equal(b.status, "in_progress");
  assert.equal(b.executed, false);
  release();
  await a;
  assert.equal(runs, 1);
});
