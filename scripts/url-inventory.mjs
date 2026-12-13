// Inventory of public story URL paths, parsed statically from lib/posts.ts
// and lib/laws.ts. Used to confirm no published URL disappears.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export function extractSlugs(source) {
  return [...source.matchAll(/^\s*slug:\s*"([^"\n]+)"/gm)].map((m) => m[1]);
}

export function inventoryFromSources({ posts = "", laws = "" }) {
  const urls = new Set([
    ...extractSlugs(posts).map((s) => `/article/${s}`),
    ...extractSlugs(laws).map((s) => `/laws/${s}`),
  ]);
  return [...urls].sort();
}

export function buildInventory(root) {
  return inventoryFromSources({
    posts: readFileSync(join(root, "lib/posts.ts"), "utf8"),
    laws: readFileSync(join(root, "lib/laws.ts"), "utf8"),
  });
}

// Entries present in `before` but missing from `after`.
export function diffInventory(before, after) {
  const have = new Set(after);
  return before.filter((u) => !have.has(u));
}

function main(argv) {
  const [flag, file] = argv;
  if ((flag !== "--write" && flag !== "--check") || !file) {
    console.error("usage: node scripts/url-inventory.mjs --write|--check <file>");
    return 2;
  }
  const root = join(fileURLToPath(import.meta.url), "../..");
  const current = buildInventory(root);
  if (flag === "--write") {
    writeFileSync(file, current.join("\n") + "\n");
    console.log(`Wrote ${current.length} URLs to ${file}`);
    return 0;
  }
  const baseline = readFileSync(file, "utf8").split("\n").filter(Boolean);
  const removed = diffInventory(baseline, current);
  if (removed.length) {
    console.error(`${removed.length} baseline URL(s) missing:`);
    for (const u of removed) console.error(`  ${u}`);
    return 1;
  }
  console.log(`OK: all ${baseline.length} baseline URLs present (${current.length} now).`);
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  process.exit(main(process.argv.slice(2)));
}
