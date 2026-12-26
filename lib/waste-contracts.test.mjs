// Run with: node --test lib/waste-contracts.test.mjs
// Checks that each contract on /trash-pickup still matches the Wire articles it
// cites. It does not check that the articles themselves are right.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  WASTE_CHECKED,
  WASTE_CONTRACTS,
  WASTE_STATUS_LABEL,
  groupByGovernment,
  selectWasteCoverage,
} from "./waste-contracts.ts";
import { TRASH } from "./jackson-trash.ts";

// lib/posts.ts is read as text: node cannot load its extensionless import.
const source = readFileSync(new URL("./posts.ts", import.meta.url), "utf8");

function post(slug) {
  const start = source.indexOf(`\n    slug: "${slug}",`);
  assert.ok(start >= 0, `no post with slug ${slug}`);
  const end = source.indexOf('\n    slug: "', start + 1);
  const block = source.slice(start, end < 0 ? source.length : end);
  const unescape = (s) => s.replace(/\\(["\\])/g, "$1");
  return {
    date: block.match(/\bdate:\s*"([^"]*)"/)?.[1],
    dek: unescape(block.match(/\bdek:\s*"((?:[^"\\]|\\.)*)"/)?.[1] ?? ""),
    text: unescape(block),
  };
}

const cited = (c) => c.slugs.map(post);

// Every string a reader can see that the entry itself supplies.
const prose = (c) =>
  [
    c.summary,
    c.service,
    c.note,
    c.cost,
    ...c.dates.map((d) => d.label),
    ...c.money.flatMap((m) => [m.amount, m.measures]),
  ].filter((s) => s !== undefined);

test("ids are unique", () => {
  const ids = WASTE_CONTRACTS.map((c) => c.id);
  assert.equal(new Set(ids).size, ids.length);
});

test("required fields are present", () => {
  for (const c of WASTE_CONTRACTS) {
    for (const key of ["id", "government", "contractor", "service", "summary", "asOf"]) {
      assert.ok(typeof c[key] === "string" && c[key].trim(), `${c.id}: ${key}`);
    }
    for (const key of ["slugs", "evidence"]) {
      assert.ok(Array.isArray(c[key]) && c[key].length > 0, `${c.id}: ${key}`);
    }
  }
});

test("every status has a label", () => {
  for (const c of WASTE_CONTRACTS) {
    assert.ok(Object.hasOwn(WASTE_STATUS_LABEL, c.status), `${c.id}: ${c.status}`);
  }
});

test("every date is a real yyyy-mm-dd date", () => {
  const dates = [
    WASTE_CHECKED,
    ...WASTE_CONTRACTS.flatMap((c) => [c.asOf, ...c.dates.map((d) => d.date)]),
  ];
  for (const iso of dates) {
    assert.match(iso, /^\d{4}-\d{2}-\d{2}$/);
    const [y, m, d] = iso.split("-").map(Number);
    assert.equal(new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10), iso);
  }
});

test("every slug exists in lib/posts.ts", () => {
  for (const c of WASTE_CONTRACTS) {
    for (const slug of c.slugs) post(slug);
  }
});

test("asOf is the newest cited article's date and not after WASTE_CHECKED", () => {
  for (const c of WASTE_CONTRACTS) {
    const newest = cited(c).map((p) => p.date).sort().at(-1);
    assert.equal(c.asOf, newest, c.id);
    assert.ok(c.asOf <= WASTE_CHECKED, c.id);
  }
});

test("every evidence quote appears verbatim in a cited article", () => {
  for (const c of WASTE_CONTRACTS) {
    for (const { slug, quote } of c.evidence) {
      assert.ok(c.slugs.includes(slug), `${c.id}: ${slug} is not in slugs`);
      assert.ok(quote.trim(), `${c.id}: empty quote`);
      assert.ok(post(slug).text.includes(quote), `${c.id}: not in ${slug}: ${quote}`);
    }
  }
});

test("every cited slug has evidence", () => {
  for (const c of WASTE_CONTRACTS) {
    for (const slug of c.slugs) {
      assert.ok(c.evidence.some((e) => e.slug === slug), `${c.id}: ${slug}`);
    }
  }
});

// Whole figures only, so "$870,57" does not pass as part of "$870,573".
const figures = (s) => (s.match(/\$\d[\d,]*(?:\.\d+)?/g) ?? []).map((m) => m.replace(/,+$/, ""));

test("every dollar figure appears in a cited article", () => {
  for (const c of WASTE_CONTRACTS) {
    const known = new Set(cited(c).flatMap((p) => figures(p.text)));
    for (const figure of prose(c).flatMap(figures)) {
      assert.ok(known.has(figure), `${c.id}: ${figure}`);
    }
  }
});

test("every source URL appears in a cited article", () => {
  for (const c of WASTE_CONTRACTS) {
    const articles = cited(c);
    for (const { url } of c.sources) {
      assert.ok(articles.some((p) => p.text.includes(url)), `${c.id}: ${url}`);
    }
  }
});

test("no entry relies only on morning briefs", () => {
  for (const c of WASTE_CONTRACTS) {
    assert.ok(c.slugs.some((s) => !s.startsWith("morning-brief")), c.id);
  }
});

test("no entry cites an opinion piece", () => {
  for (const c of WASTE_CONTRACTS) {
    for (const slug of c.slugs) {
      assert.ok(!post(slug).dek.startsWith("Opinion."), `${c.id}: ${slug}`);
    }
  }
});

test("display strings have no dashes or straight quotes", () => {
  const strings = [
    ...Object.values(WASTE_STATUS_LABEL),
    ...WASTE_CONTRACTS.flatMap((c) => [
      c.government,
      c.contractor,
      ...prose(c),
      ...c.dates.flatMap((d) => (d.vote === undefined ? [] : [d.vote])),
      ...c.sources.map((s) => s.label),
    ]),
  ];
  for (const s of strings) assert.doesNotMatch(s, /[\u2014\u2013'"]/);
});

test("every entry states money or says what is known about the cost", () => {
  for (const c of WASTE_CONTRACTS) {
    assert.ok(c.money.length > 0 || c.cost?.trim(), c.id);
  }
});

test("Jackson's current collection contractor is the guide's hauler", () => {
  const current = WASTE_CONTRACTS.filter(
    (c) =>
      c.government === "City of Jackson" &&
      c.status === "in-effect" &&
      /garbage collection/i.test(c.service),
  );
  assert.equal(current.length, 1);
  assert.equal(current[0].contractor, TRASH.hauler.name);
});

test("selectWasteCoverage matches title or dek, skips briefs, keeps order and limits", () => {
  const fixture = [
    { slug: "a", title: "Landfill gate opens", dek: "" },
    { slug: "b", title: "Road paving", dek: "Nothing else." },
    { slug: "morning-brief-2026-01-01", title: "Trash pickup", dek: "" },
    { slug: "c", title: "Council votes", dek: "A new garbage hauler." },
    { slug: "d", title: "Delta Waste Solutions wins", dek: "" },
  ];
  const slugs = (posts) => posts.map((p) => p.slug);
  assert.deepEqual(slugs(selectWasteCoverage(fixture)), ["a", "c", "d"]);
  assert.deepEqual(slugs(selectWasteCoverage(fixture, 2)), ["a", "c"]);
});

test("groupByGovernment keeps first-appearance order", () => {
  const fixture = [
    { id: "a1", government: "A" },
    { id: "b1", government: "B" },
    { id: "a2", government: "A" },
  ];
  const groups = groupByGovernment(fixture);
  assert.deepEqual(
    groups.map((g) => g.government),
    ["A", "B"],
  );
  assert.deepEqual(
    groups.map((g) => g.entries.map((e) => e.id)),
    [["a1", "a2"], ["b1"]],
  );
});
