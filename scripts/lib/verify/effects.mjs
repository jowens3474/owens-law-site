// Effectively-once external effects: durable intent, then lookup-before-retry,
// fenced against stale workers. Store interface: get / set / compareAndSet
// (see memory-store.mjs).

export class StaleFencingTokenError extends Error {
  constructor(key, token, current) {
    super(`stale fencing token ${token} < ${current} for ${key}`);
    this.name = "StaleFencingTokenError";
    this.reason = "stale_fencing_token";
  }
}

// Same-process coalescing: a second call for a key already executing here
// awaits the first instead of re-running it.
const inflight = new WeakMap();

async function advanceFence(store, key, token) {
  const fenceKey = `fence:${key}`;
  for (;;) {
    const current = await store.get(fenceKey);
    if (current !== undefined && token < current) throw new StaleFencingTokenError(key, token, current);
    if (current === token) return;
    if (await store.compareAndSet(fenceKey, current, token)) return;
  }
}

async function assertFence(store, key, token) {
  const current = await store.get(`fence:${key}`);
  if (current !== undefined && token < current) throw new StaleFencingTokenError(key, token, current);
}

// A live lease makes a second caller (another process sharing the store) get
// "in_progress" instead of executing. Pass leaseMs: 0 only to disable that.
export const DEFAULT_LEASE_MS = 5 * 60 * 1000;

const ownerId = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;

export async function performEffect({ store, key, fencingToken, lookup, execute, leaseMs = DEFAULT_LEASE_MS, now = () => Date.now() }) {
  if (!Number.isInteger(fencingToken)) throw new TypeError("fencingToken must be an integer");
  await advanceFence(store, key, fencingToken);

  let perStore = inflight.get(store);
  if (!perStore) inflight.set(store, (perStore = new Map()));
  const running = perStore.get(key);
  if (running) {
    const shared = await running;
    return { ...shared, executed: false, coalesced: true };
  }
  const work = attempt({ store, key, fencingToken, lookup, execute, leaseMs, now });
  perStore.set(key, work);
  try {
    return await work;
  } finally {
    perStore.delete(key);
  }
}

async function attempt({ store, key, fencingToken, lookup, execute, leaseMs, now }) {
  const effectKey = `effect:${key}`;
  const owner = ownerId();
  const intent = { state: "intent", owner, fencingToken, startedAt: now() };

  let existing = await store.get(effectKey);
  if (existing === undefined && !(await store.compareAndSet(effectKey, undefined, intent))) {
    existing = await store.get(effectKey); // lost a race to another process
  } else if (existing === undefined) {
    existing = intent;
  }

  let current = intent;
  if (existing !== intent) {
    if (existing.state === "done") return { status: "done", result: existing.result, executed: false };
    if (existing.owner !== owner && leaseMs > 0 && now() - existing.startedAt < leaseMs) {
      return { status: "in_progress", executed: false };
    }
    let seen;
    try {
      const answer = await lookup();
      seen = typeof answer === "string" ? { status: answer } : answer;
    } catch {
      seen = { status: "unknown" };
    }
    if (seen?.status === "done") {
      const result = seen.result ?? existing.result ?? null;
      await store.set(effectKey, { state: "done", result, fencingToken, completedAt: now() });
      return { status: "done", result, executed: false };
    }
    if (seen?.status !== "absent") return { status: "held_unknown", executed: false };
    // Absent: take over the intent, then execute.
    if (!(await store.compareAndSet(effectKey, existing, intent))) {
      return { status: "held_unknown", executed: false };
    }
    current = intent;
  }

  await assertFence(store, key, fencingToken);
  const result = await execute();
  const done = { state: "done", result: result ?? null, fencingToken, completedAt: now() };
  if (!(await store.compareAndSet(effectKey, current, done))) {
    const latest = await store.get(effectKey);
    return { status: "executed", result: result ?? null, executed: true, recorded: latest?.state === "done" };
  }
  return { status: "executed", result: result ?? null, executed: true, recorded: true };
}
