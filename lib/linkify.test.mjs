import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { linkify } from "./linkify.ts";

const joined = (s) => linkify(s).map((x) => x.text).join("");
const hrefs = (s) => linkify(s).filter((x) => x.href).map((x) => x.href);

test("trailing punctuation is trimmed", () => {
  assert.deepEqual(hrefs("See https://a.com/x."), ["https://a.com/x"]);
  assert.deepEqual(hrefs("See https://a.com/x, then"), ["https://a.com/x"]);
  assert.deepEqual(hrefs("[https://a.com/x]"), ["https://a.com/x"]);
  assert.deepEqual(hrefs("“https://a.com/x”"), ["https://a.com/x"]);
  assert.equal(joined("See https://a.com/x.;"), "See https://a.com/x.;");
});

test("balanced parens stay, wrapping parens go", () => {
  assert.deepEqual(hrefs("https://en.wikipedia.org/wiki/Foo_(bar)"), [
    "https://en.wikipedia.org/wiki/Foo_(bar)",
  ]);
  assert.deepEqual(hrefs("(https://a.com/x)"), ["https://a.com/x"]);
  assert.deepEqual(hrefs("(see https://en.wikipedia.org/wiki/Foo_(bar))"), [
    "https://en.wikipedia.org/wiki/Foo_(bar)",
  ]);
});

test("multiple URLs", () => {
  assert.deepEqual(hrefs("a http://a.com b https://b.com/c. d"), [
    "http://a.com",
    "https://b.com/c",
  ]);
});

test("no URL", () => {
  assert.deepEqual(linkify("plain text"), [{ text: "plain text" }]);
  assert.deepEqual(linkify(""), []);
});

test("non-http schemes and bare scheme stay text", () => {
  assert.deepEqual(hrefs("javascript:alert(1) data:text/html,hi"), []);
  assert.deepEqual(hrefs("https://"), []);
  assert.equal(joined("see https://. ok"), "see https://. ok");
});

test("query strings and fragments", () => {
  assert.deepEqual(hrefs("go https://a.com/p?q=1&r=2#frag."), [
    "https://a.com/p?q=1&r=2#frag",
  ]);
});

function time(input) {
  let best = Infinity;
  for (let k = 0; k < 3; k++) {
    const t = performance.now();
    linkify(input);
    best = Math.min(best, performance.now() - t);
  }
  return Math.max(best, 0.05);
}

test("scaling is linear on adversarial inputs", () => {
  const n = 50000;
  const shapes = [
    (k) => "x https://a.com/" + "a".repeat(k) + "((( end",
    (k) => "https://a.com/" + "(".repeat(k),
    (k) => "https://a.com/" + ")".repeat(k),
    (k) => "https://a.com/" + ".".repeat(k),
    (k) => "https://a.com/x" + ".)".repeat(k / 2),
    (k) => "https://".repeat(k / 8),
  ];
  for (const shape of shapes) {
    const small = shape(n);
    const big = shape(8 * n);
    const ratio = time(big) / time(small);
    assert.ok(ratio < 20, `8x input took ${ratio.toFixed(1)}x as long`);
    assert.equal(joined(big), big);
  }
});

test("long runs of trailing punctuation", () => {
  const s = "https://a.com/" + ".".repeat(100000);
  assert.deepEqual(hrefs(s), ["https://a.com/"]);
  assert.equal(joined(s), s);
});

test("unbalanced closing parens and trailing punctuation", () => {
  assert.deepEqual(hrefs("(see https://a.com/x_(y))."), ["https://a.com/x_(y)"]);
  assert.equal(joined("(see https://a.com/x_(y))."), "(see https://a.com/x_(y)).");
  assert.deepEqual(hrefs("(see https://a.com/x),"), ["https://a.com/x"]);
  assert.deepEqual(hrefs("https://a.com/x_(y)),"), ["https://a.com/x_(y)"]);
  assert.deepEqual(hrefs("(https://a.com/x)."), ["https://a.com/x"]);
});

test("unclosed open paren inside the URL stays in the link", () => {
  assert.deepEqual(hrefs("https://a.com/x(y z"), ["https://a.com/x(y"]);
  assert.deepEqual(hrefs("https://a.com/x(y."), ["https://a.com/x(y"]);
});

test("scheme matching is case-sensitive and limited to http(s)", () => {
  // Intended: uppercase schemes are not linked (the regex is case-sensitive).
  assert.deepEqual(hrefs("HTTP://a.com HTTPS://a.com"), []);
  assert.deepEqual(hrefs("ftp://x file://x mailto:a@b.c"), []);
  assert.equal(joined("ftp://x file://x"), "ftp://x file://x");
});

test("javascript: inside a query string is still a plain https link", () => {
  assert.deepEqual(hrefs("https://a.com/?u=javascript:alert(1)"), [
    "https://a.com/?u=javascript:alert(1)",
  ]);
});

test("degenerate hosts after trimming stay text", () => {
  for (const s of ["https://(", "http://(", "https://-", "https://.", "http://()"]) {
    assert.deepEqual(hrefs(s), [], s);
    assert.equal(joined(s), s);
  }
  assert.deepEqual(hrefs("https://a"), ["https://a"]);
});

// Load the real lib/posts.ts and call its real getAllPosts(), so the text under
// test is what the article page renders (smartenPost output). posts.ts cannot be
// imported directly under plain node: it imports "react" and an extensionless
// "./typography". We strip types in memory, replace those two imports (react's
// cache becomes identity; typography points at the real typography.ts), and
// import the result from a data: URL. posts.ts itself is not modified.
async function loadPosts() {
  const src = readFileSync(new URL("./posts.ts", import.meta.url), "utf8");
  const typo = new URL("./typography.ts", import.meta.url).href;
  const shimmed = src
    .replace(/^import \{ cache \} from "react";$/m, "const cache = (fn) => fn;")
    .replace(
      /^import \{ smartenPost \} from "\.\/typography";$/m,
      `import { smartenPost } from ${JSON.stringify(typo)};`,
    );
  assert.ok(!/from "react"|from "\.\/typography"/.test(shimmed));
  const js = stripTypeScriptTypes(shimmed);
  const mod = await import(
    "data:text/javascript;base64," + Buffer.from(js).toString("base64")
  );
  return mod.getAllPosts();
}

const RAW_URL = /https?:\/\/[^\s<>"\u2018\u2019\u201c\u201d]*[\p{L}\p{N}][^\s<>"\u2018\u2019\u201c\u201d]*/gu;

test("corpus: every body paragraph and note round-trips and every URL links", async () => {
  const posts = await loadPosts();
  assert.ok(posts.length > 100, `only ${posts.length} posts`);
  let fields = 0;
  let urls = 0;
  for (const post of posts) {
    const texts = [...post.body, ...(post.note ? [post.note] : [])];
    for (const text of texts) {
      fields++;
      const segs = linkify(text);
      assert.equal(segs.map((x) => x.text).join(""), text, post.slug);
      // Offsets of every link segment.
      const starts = new Map();
      let off = 0;
      for (const seg of segs) {
        if (seg.href) {
          assert.equal(seg.href, seg.text);
          starts.set(off, seg.href);
        }
        off += seg.text.length;
      }
      // Every https?:// occurrence must begin a link segment.
      for (const m of text.matchAll(RAW_URL)) {
        urls++;
        const href = starts.get(m.index);
        assert.ok(href, `${post.slug}: ${m[0]} not linked`);
        assert.ok(m[0].startsWith(href), `${post.slug}: ${href} vs ${m[0]}`);
      }
    }
  }
  assert.ok(fields > 500, `only ${fields} fields`);
  assert.ok(urls > 100, `only ${urls} URLs`);
});
