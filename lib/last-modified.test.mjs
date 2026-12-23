// Run with: node --test lib/last-modified.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { lastModified } from "./last-modified.ts";
import { TRASH } from "./jackson-trash.ts";
import { JPS } from "./jackson-schools.ts";
import { HOMICIDES } from "./jackson-homicides.ts";

test("last modified is the later of the content change and the check", () => {
  assert.equal(lastModified({ checked: "2026-11-25", updated: "2026-12-12" }), "2026-12-12");
  assert.equal(lastModified({ checked: "2027-01-03", updated: "2026-12-12" }), "2027-01-03");
  assert.equal(lastModified({ checked: "2026-11-25" }), "2026-11-25");
});

test("each guide with a content date gives a real ISO date", () => {
  for (const data of [TRASH, JPS, HOMICIDES]) {
    assert.match(data.updated, /^\d{4}-\d{2}-\d{2}$/);
    assert.ok(lastModified(data) >= data.checked);
  }
});
