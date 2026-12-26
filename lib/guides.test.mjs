import assert from "node:assert";
import { readFileSync } from "node:fs";

// guides.ts imports sibling modules without extensions, which plain node
// cannot load, so this reads the source text instead.
const src = readFileSync(new URL("./guides.ts", import.meta.url), "utf8");

const names = [
  ...src
    .split("export const GUIDE_GROUPS = [")[1]
    .split("] as const")[0]
    .matchAll(/"([^"]+)"/g),
].map((m) => m[1]);
assert.ok(names.length > 0);

const entries = [...src.matchAll(/^ {4}href: "([^"]+)",\n {4}group: "([^"]+)",/gm)];
const hrefCount = [...src.matchAll(/^ {4}href: "/gm)].length;

// every guide has a known group, and each guide is listed once
assert.equal(entries.length, hrefCount);
assert.equal(new Set(entries.map((e) => e[1])).size, entries.length);
for (const [, href, group] of entries) {
  assert.ok(names.includes(group), `${href} has an unknown group`);
}

// no group heading is empty
for (const n of names) {
  assert.ok(entries.some((e) => e[2] === n), `${n} has no guides`);
}
