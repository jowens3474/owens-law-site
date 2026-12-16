// A JSON-file store with the interface the gate needs: get, set,
// compareAndSet (same semantics as memory-store.mjs). The desks keep it in
// data/verify/state.json, committed with each run, so the gate's record that
// enforcement began survives between runs. A desk run is the only writer at a
// time (each desk workflow has a concurrency group).
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export function createFileStore(path) {
  const read = () => {
    let raw;
    try {
      raw = readFileSync(path, "utf8");
    } catch (err) {
      if (err?.code === "ENOENT") return {};
      throw err;
    }
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error(`${path} is not a JSON object`);
    return data;
  };
  const write = (data) => {
    mkdirSync(dirname(path), { recursive: true });
    const tmp = `${path}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(data, null, 2)}\n`);
    renameSync(tmp, path);
  };
  const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  return {
    async get(key) {
      return read()[key];
    },
    async set(key, value) {
      const data = read();
      data[key] = value;
      write(data);
    },
    async compareAndSet(key, expected, next) {
      const data = read();
      if (!same(data[key], expected)) return false;
      data[key] = next;
      write(data);
      return true;
    },
  };
}
