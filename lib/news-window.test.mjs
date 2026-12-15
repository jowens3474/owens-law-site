// Run with: node --test lib/news-window.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";
import { inNewsWindow } from "./news-window.ts";

const HOUR = 60 * 60 * 1000;

// Load the real lib/posts.ts: strip types in memory, replace its react and
// extensionless ./typography imports, and import the result from a data: URL.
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
  return import("data:text/javascript;base64," + Buffer.from(js).toString("base64"));
}

test("a same-day article is in window using its real publish time", () => {
  const now = Date.parse("2026-12-14T12:00:00Z");
  assert.equal(inNewsWindow("2026-12-14T04:54:00Z", now), true);
  assert.equal(inNewsWindow("2026-12-13", now), true);
});

test("real publish time stays in window where midnight-UTC date would not", () => {
  const now = Date.parse("2026-12-16T00:30:00Z");
  // Old behavior: date-only value parses to midnight UTC, 48.5h earlier.
  assert.equal(inNewsWindow("2026-12-13", now), false);
  assert.equal(inNewsWindow("2026-12-14T04:54:00Z", now), true);
});

test("48 hour boundary", () => {
  const now = Date.parse("2026-12-14T12:00:00Z");
  assert.equal(inNewsWindow(new Date(now - 48 * HOUR).toISOString(), now), true);
  assert.equal(inNewsWindow(new Date(now - 49 * HOUR).toISOString(), now), false);
});

test("unparseable dates are excluded", () => {
  assert.equal(inNewsWindow("not a date", Date.now()), false);
});

test("briefs are identified; normal articles are not", async () => {
  const { isBrief } = await loadPosts();
  const brief = { tags: ["morning-brief", "jackson"] };
  const normal = { tags: ["jackson"] };
  assert.equal(isBrief(brief), true);
  assert.equal(isBrief(normal), false);
  assert.equal(isBrief({}), false);
  assert.deepEqual([brief, normal].filter((p) => !isBrief(p)), [normal]);
});

test("publishedDateTime feeds the news window", async () => {
  const { publishedDateTime } = await loadPosts();
  const noon = Date.parse("2026-12-14T12:00:00Z");
  const stamped = { date: "2026-12-13", publishedAt: "2026-12-14T04:54:00Z" };
  assert.equal(publishedDateTime(stamped), "2026-12-14T04:54:00.000Z");
  assert.equal(inNewsWindow(publishedDateTime(stamped), noon), true);
  const old = { date: "2026-12-12", publishedAt: new Date(noon - 49 * HOUR).toISOString() };
  assert.equal(inNewsWindow(publishedDateTime(old), noon), false);
});

test("publishedDateTime clamps to Chicago start of date and falls back", async () => {
  const { publishedDateTime } = await loadPosts();
  // Stamped before its date began in Chicago (CST midnight = 06:00Z): clamped.
  assert.equal(
    publishedDateTime({ date: "2026-12-14", publishedAt: "2026-12-14T02:00:00Z" }),
    "2026-12-14T06:00:00.000Z",
  );
  // CDT midnight = 05:00Z.
  assert.equal(
    publishedDateTime({ date: "2026-07-14", publishedAt: "2026-07-14T01:00:00Z" }),
    "2026-07-14T05:00:00.000Z",
  );
  // No stamp, or an unparseable one: plain date.
  assert.equal(publishedDateTime({ date: "2026-12-13" }), "2026-12-13");
  assert.equal(publishedDateTime({ date: "2026-12-13", publishedAt: "bad" }), "2026-12-13");
});
