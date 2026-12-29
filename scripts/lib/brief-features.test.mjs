import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { featureFor, featurePrompt, readBriefFeatures } from "./brief-features.mjs";

const SHIPPED = fileURLToPath(new URL("../../data/brief-features.json", import.meta.url));
const DATE = "2026-12-30";

const good = (changes = {}) => ({
  id: "ok",
  dates: [DATE],
  topic: "A topic",
  facts: ["A fact."],
  link: "https://www.thejacksonwire.com/trash-pickup",
  sources: ["https://example.com/a"],
  ...changes,
});

test("the shipped file yields the trash entry on its two dates only", () => {
  const list = readBriefFeatures(SHIPPED);
  assert.equal(list.length, 1);
  for (const day of ["2026-12-30", "2026-12-31"]) {
    assert.equal(featureFor(list, day)?.id, "trash-new-year-2027", day);
  }
  for (const day of ["2026-12-29", "2027-01-01"]) {
    assert.equal(featureFor(list, day), null, day);
  }
});

test("a missing file, bad JSON and a non-array give an empty list", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "brief-features-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const file = join(dir, "f.json");
  assert.deepEqual(readBriefFeatures(join(dir, "none.json")), []);
  assert.deepEqual(readBriefFeatures(dir), []);
  writeFileSync(file, "[{");
  assert.deepEqual(readBriefFeatures(file), []);
  writeFileSync(file, '{"id":"x"}');
  assert.deepEqual(readBriefFeatures(file), []);
});

test("an invalid entry is skipped and a later valid one is still found", () => {
  const dash = String.fromCharCode(0x2014);
  const enDash = String.fromCharCode(0x2013);
  const bad = {
    "not an object": null,
    "empty id": good({ id: " " }),
    "empty topic": good({ topic: "" }),
    "dates not an array": good({ dates: DATE }),
    "bad date": good({ dates: [DATE, "Dec. 31"] }),
    "impossible date": good({ dates: [DATE, "2026-12-32"] }),
    "wrong link host": good({ link: "https://example.com/trash-pickup" }),
    "lookalike link host": good({ link: "https://www.thejacksonwire.com.example.com/x" }),
    "http source": good({ sources: ["http://example.com/a"] }),
    "no sources": good({ sources: [] }),
    "too many sources": good({ sources: Array(5).fill("https://example.com/a") }),
    "empty facts": good({ facts: [] }),
    "blank fact": good({ facts: [""] }),
    "too many facts": good({ facts: Array(9).fill("A fact.") }),
    "over-long fact": good({ facts: ["a".repeat(401)] }),
    "em dash": good({ facts: [`A${dash}fact.`] }),
    "en dash": good({ topic: `A ${enDash} topic` }),
    "control character": good({ facts: ["A\nfact."] }),
    "invisible character": good({ topic: `A${String.fromCharCode(0x200b)}topic` }),
  };
  for (const [why, entry] of Object.entries(bad)) {
    assert.equal(featureFor([entry], DATE), null, why);
    assert.equal(featureFor([entry, good({ id: "later" })], DATE)?.id, "later", why);
  }
});

test("entries at the limits are accepted", () => {
  const entry = good({
    facts: Array(8).fill("a".repeat(400)),
    sources: Array(4).fill("https://example.com/a"),
  });
  assert.equal(featureFor([entry], DATE), entry);
  assert.equal(featureFor(null, DATE), null);
});

test("the prompt carries the facts, sources, link and the makeup date rule", () => {
  const feature = featureFor(readBriefFeatures(SHIPPED), DATE);
  const prompt = featurePrompt(feature);
  feature.facts.forEach((fact, i) => assert.ok(prompt.includes(`${i + 1}. ${fact}`), fact));
  for (const source of feature.sources) assert.ok(prompt.includes(source), source);
  assert.ok(prompt.includes(feature.link));
  assert.ok(prompt.includes("Do not state any makeup pickup date as fact unless a source page names it."));
});

test("the shipped facts name no makeup date", () => {
  const facts = featureFor(readBriefFeatures(SHIPPED), DATE).facts.join(" ");
  assert.ok(!facts.includes("Jan. 2"));
  assert.ok(!facts.includes("Jan. 5"));
});
