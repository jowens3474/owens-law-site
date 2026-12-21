import assert from "node:assert";
import { siteFontPreloads, articleFontPreloads } from "./font-policy.ts";

const FILES = [
  "/fonts/bodoni-moda-latin-c1de3473cec3.woff2",
  "/fonts/libre-franklin-latin-d21d1545591d.woff2",
  "/fonts/jetbrains-mono-latin-1e06740a02a4.woff2",
  "/fonts/source-serif-4-latin-italic-4dbf66388323.woff2",
  "/fonts/source-serif-4-latin-8e38e3fbd74d.woff2",
];

// exactly two site-wide entries
assert.deepEqual(siteFontPreloads(FILES), [FILES[0], FILES[1]]);

// exactly one serif entry, upright, never the italic (in either order)
assert.deepEqual(articleFontPreloads(FILES), [FILES[4]]);
assert.deepEqual(articleFontPreloads([...FILES].reverse()), [FILES[4]]);

// a missing family throws loudly
assert.throws(
  () => siteFontPreloads(FILES.filter((f) => !f.includes("bodoni"))),
  /bodoni-moda-latin-/,
);
assert.throws(
  () => siteFontPreloads(FILES.filter((f) => !f.includes("libre-franklin"))),
  /libre-franklin-latin-/,
);
assert.throws(
  () => articleFontPreloads(FILES.filter((f) => !f.includes("8e38"))),
  /source-serif-4-latin-/,
);

// renamed hashes still match
const RENAMED = FILES.map((f) => f.replace(/[0-9a-f]{12}/, "aaaaaaaaaaaa"));
assert.equal(siteFontPreloads(RENAMED).length, 2);
assert.equal(articleFontPreloads(RENAMED).length, 1);
assert.ok(!articleFontPreloads(RENAMED)[0].includes("italic"));

// an italic file of a site family is never chosen, whatever the order
const WITH_ITALIC = ["/fonts/bodoni-moda-latin-italic-aaaaaaaaaaaa.woff2", ...FILES];
assert.deepEqual(siteFontPreloads(WITH_ITALIC), [FILES[0], FILES[1]]);
