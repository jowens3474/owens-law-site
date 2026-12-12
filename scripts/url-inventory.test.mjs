import { test } from "node:test";
import assert from "node:assert/strict";
import { extractSlugs, inventoryFromSources, diffInventory } from "./url-inventory.mjs";

const POSTS = `type Post = {\n  slug: string; // x\n};\n//   slug: "commented-example",\nconst POSTS = [\n  {\n    slug: "b-post",\n  },\n  {\n    slug: "a-post",\n  },\n];`;
const LAWS = `  {\n    slug: "law-one",\n  },\n`;

test("extractSlugs finds quoted slugs only", () => {
  assert.deepEqual(extractSlugs(POSTS), ["b-post", "a-post"]);
});

test("inventory is sorted with route prefixes", () => {
  assert.deepEqual(inventoryFromSources({ posts: POSTS, laws: LAWS }), [
    "/article/a-post",
    "/article/b-post",
    "/laws/law-one",
  ]);
});

test("diffInventory returns removed entries only", () => {
  const before = ["/article/a", "/article/b", "/laws/c"];
  assert.deepEqual(diffInventory(before, ["/article/a", "/article/new", "/laws/c"]), ["/article/b"]);
  assert.deepEqual(diffInventory(before, before), []);
});
