import { test } from "node:test";
import assert from "node:assert/strict";
import { spliceArticle, buildEntry, POSTS_ANCHOR } from "./posts-splice.mjs";

const HEAD = "import type { Post } from \"./types\";\n\n// $& $1 `x`\n";
const EXISTING = `  {\n    slug: "old-one",\n    title: "Old",\n  },\n`;
const TAIL = "];\n\nexport const other = 1;\n";
const SOURCE = HEAD + POSTS_ANCHOR + EXISTING + TAIL;

const article = (over = {}) => ({
  slug: "new-one",
  title: "New",
  dek: "Dek",
  category: "politics",
  date: "2026-01-02",
  publishedAt: "2026-01-02T03:04:05.000Z",
  body: ["One.", "Two."],
  ...over,
});

test("inserts exactly one entry at the top and leaves the rest byte-identical", () => {
  const out = spliceArticle(SOURCE, article());
  const entry = buildEntry(article());
  assert.equal(out, HEAD + POSTS_ANCHOR + entry + EXISTING + TAIL);
  assert.equal(out.split("slug:").length - 1, 2);
  assert.ok(out.startsWith(HEAD + POSTS_ANCHOR));
  assert.ok(out.endsWith(EXISTING + TAIL));
});

test("tricky strings survive exactly", () => {
  const nasty = "Q \"quoted\" \\ back $& $1 $$ `tick` ${x} </script>   \n nl";
  const a = article({ title: nasty, dek: nasty, body: [nasty, "ok"] });
  const out = spliceArticle(SOURCE, a);
  const entry = out.slice(HEAD.length + POSTS_ANCHOR.length, out.length - EXISTING.length - TAIL.length);
  const m = (name) => JSON.parse(entry.match(new RegExp(`${name}: ([^\\n]*),\\n`))[1]);
  assert.equal(m("title"), nasty);
  assert.equal(m("dek"), nasty);
  assert.ok(entry.includes(`      ${JSON.stringify(nasty)},\n`));
  assert.ok(out.endsWith(EXISTING + TAIL));
});

test("entry parses as an object literal and optional fields round trip", () => {
  const a = article({ categories: ["a", "b"], tags: ["explainer"], seoTitle: "Short" });
  const entry = buildEntry(a).trim().replace(/,$/, "");
  const obj = new Function(`return (${entry});`)();
  assert.deepEqual(obj, { ...a, author: "Jackson Wire Staff", views: 0 });
});

test("duplicate slug is rejected", () => {
  assert.throws(() => spliceArticle(SOURCE, article({ slug: "old-one" })), /already exists/);
});

test("missing anchor is rejected", () => {
  assert.throws(() => spliceArticle("export const x = 1;\n", article()), /anchor/);
});

test("categories and tags are emitted exactly as given (no filtering here)", () => {
  const entry = buildEntry(article({ categories: ["politics", "education"], tags: ["zzz-not-allowlisted", "a"] }));
  assert.ok(entry.includes(`    categories: ${JSON.stringify(["politics", "education"])},\n`));
  assert.ok(entry.includes(`    tags: ${JSON.stringify(["zzz-not-allowlisted", "a"])},\n`));
});
