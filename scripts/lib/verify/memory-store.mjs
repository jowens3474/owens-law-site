// In-memory async store with compare-and-set, for tests and local runs.
// Interface: get(key), set(key, value), compareAndSet(key, expected, next).
// `expected === undefined` means "key must be absent". Values are compared and
// stored as JSON, so callers cannot mutate stored state by reference.
export function createMemoryStore() {
  const data = new Map();
  const tick = () => Promise.resolve();
  const parse = (raw) => (raw === undefined ? undefined : JSON.parse(raw));
  return {
    async get(key) {
      await tick();
      return parse(data.get(key));
    },
    async set(key, value) {
      await tick();
      data.set(key, JSON.stringify(value));
    },
    async compareAndSet(key, expected, next) {
      await tick();
      const current = data.get(key);
      const want = expected === undefined ? undefined : JSON.stringify(expected);
      if (current !== want) return false;
      data.set(key, JSON.stringify(next));
      return true;
    },
  };
}
