import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateFood } from "../scripts/food-check.mjs";
import {
  TRIED_STORAGE_KEY,
  countTried,
  directionsUrl,
  parseTried,
  toggleTried,
} from "./food-core.mjs";

const read = (name) =>
  JSON.parse(readFileSync(new URL(`../data/food/${name}`, import.meta.url), "utf8"));
const spotsFile = read("spots.json");
const listsFile = read("lists.json");

// A small valid dataset, so the validator's tests do not depend on what is
// on the real lists today: twelve spots, a list of ten ("alpha") and a
// second list of ten ("beta") that shares eight of those spots and adds
// spot-11 and spot-12.
function fixture() {
  const spots = Array.from({ length: 12 }, (_, i) => ({
    id: `spot-${i + 1}`,
    name: `Spot ${i + 1}`,
    area: i % 2 ? "Fondren" : "Downtown",
    address: `${i + 1} Main St, Jackson, MS 39201`,
    status: "open",
  }));
  const entries = (ids) =>
    ids.map((n, i) => ({
      rank: i + 1,
      spot: `spot-${n}`,
      knownFor: `Known for dish ${n}.`,
      jasonsNote: "",
      visited: null,
    }));
  const lists = [
    { slug: "alpha", title: "Alpha", seoTitle: "Alpha SEO", entries: entries([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) },
    { slug: "beta", title: "Beta", seoTitle: "Beta SEO", entries: entries([9, 10, 11, 12, 1, 2, 3, 4, 5, 6]) },
  ];
  return [{ spots }, { updated: "2026-12-27", areas: ["Downtown", "Fondren"], lists }];
}

// The errors for the fixture with one change made to it.
function broken(change) {
  const [spots, lists] = fixture();
  change(spots, lists);
  return validateFood(spots, lists);
}
const hasError = (errors, pattern) => errors.some((e) => pattern.test(e));

test("the real food data is valid", () => {
  assert.deepEqual(validateFood(spotsFile, listsFile), []);
});

// Jason set this order himself. If he changes it, change this test with it.
test("the coffee list opens with Jason's top four, in his order", () => {
  const coffee = listsFile.lists.find((l) => l.slug === "coffee");
  const byRank = [...coffee.entries].sort((a, b) => a.rank - b.rank);
  assert.deepEqual(
    byRank.slice(0, 4).map((e) => e.spot),
    ["native-coffee", "soule-coffee", "the-bean", "cups-fondren"],
  );
});

test("the fixture is valid before anything is broken", () => {
  assert.deepEqual(validateFood(...fixture()), []);
});

test("validateFood rejects a missing top-level array", () => {
  const [spots, lists] = fixture();
  assert.ok(hasError(validateFood({}, lists), /"spots" must be an array/));
  assert.ok(hasError(validateFood(spots, {}), /"lists" must be an array/));
  assert.ok(hasError(validateFood(spots, { lists: [] }), /"areas" must be an array/));
});

test("validateFood rejects a bad or repeated spot id", () => {
  assert.ok(hasError(broken((s) => (s.spots[0].id = "Spot_One")), /id must be lowercase/));
  assert.ok(hasError(broken((s) => (s.spots[1].id = "spot-1")), /id is used twice/));
});

test("validateFood rejects a bad or repeated list slug", () => {
  assert.ok(hasError(broken((_, l) => (l.lists[0].slug = "Alpha List")), /slug must be lowercase/));
  assert.ok(hasError(broken((_, l) => (l.lists[1].slug = "alpha")), /slug is used twice/));
});

test("validateFood rejects a list that is not ten entries long", () => {
  const errors = broken((_, l) => l.lists[0].entries.pop());
  assert.ok(hasError(errors, /list "alpha": has 9 entries, expected 10/));
  assert.ok(hasError(errors, /list "alpha": no entry has rank 10/));
});

test("validateFood accepts a shorter list that sets its own size", () => {
  const errors = broken((_, l) => {
    l.lists[0].entries = l.lists[0].entries.slice(0, 5);
    l.lists[0].size = 5;
  });
  assert.deepEqual(errors, []);
  assert.ok(hasError(broken((_, l) => (l.lists[0].size = 0)), /size, when present/));
});

test("validateFood rejects a repeated or out-of-range rank", () => {
  const repeated = broken((_, l) => (l.lists[1].entries[1].rank = 1));
  assert.ok(hasError(repeated, /rank 1 is used twice/));
  assert.ok(hasError(repeated, /list "beta": no entry has rank 2/));
  assert.ok(hasError(broken((_, l) => (l.lists[1].entries[0].rank = 11)), /rank must be a whole number from 1 to 10/));
  assert.ok(hasError(broken((_, l) => (l.lists[1].entries[0].rank = "1")), /rank must be a whole number/));
});

test("validateFood rejects an entry whose spot does not exist or repeats", () => {
  assert.ok(hasError(broken((_, l) => (l.lists[0].entries[0].spot = "no-such-place")), /spot "no-such-place" is not in spots.json/));
  assert.ok(hasError(broken((_, l) => (l.lists[0].entries[1].spot = "spot-1")), /is on this list twice/));
});

test("validateFood rejects an area that is not in the areas list", () => {
  assert.ok(hasError(broken((s) => (s.spots[0].area = "Atlantis")), /area "Atlantis" is not in lists.json/));
  assert.ok(hasError(broken((_, l) => l.areas.push("Fondren")), /area "Fondren" is listed twice/));
});

test("validateFood rejects a bad status, visited date, note or updated date", () => {
  assert.ok(hasError(broken((s) => (s.spots[0].status = "moved")), /status must be "open" or "closed"/));
  assert.ok(hasError(broken((_, l) => (l.lists[0].entries[0].visited = "12/27/2026")), /visited must be null or a date/));
  assert.ok(hasError(broken((_, l) => (l.lists[0].entries[0].visited = "2026-02-30")), /visited must be null or a date/));
  assert.ok(hasError(broken((_, l) => delete l.lists[0].entries[0].jasonsNote), /jasonsNote must be a string/));
  assert.ok(hasError(broken((_, l) => (l.lists[0].note = "")), /note, when present/));
  assert.ok(hasError(broken((_, l) => (l.updated = "yesterday")), /"updated" must be a date/));
});

test("validateFood accepts a closed spot, a visit date and a note", () => {
  const errors = broken((s, l) => {
    s.spots[0].status = "closed";
    l.lists[0].note = "Jason's own ranking.";
    l.lists[0].entries[0].visited = "2026-12-27";
    l.lists[0].entries[0].jasonsNote = "Get the cortado.";
  });
  assert.deepEqual(errors, []);
});

test("directionsUrl is a Google Maps search for the name and address", () => {
  const url = new URL(
    directionsUrl({ name: "Hal & Mal's", address: "200 S Commerce St, Jackson, MS 39201" }),
  );
  assert.equal(url.origin + url.pathname, "https://www.google.com/maps/search/");
  assert.equal(url.searchParams.get("api"), "1");
  assert.equal(
    url.searchParams.get("query"),
    "Hal & Mal's, 200 S Commerce St, Jackson, MS 39201",
  );
});

test("directionsUrl encodes characters that would break the link", () => {
  const url = directionsUrl({
    name: "Soulé Coffee + Bubble Tea",
    address: "2943 Old Canton Rd, Suite E, Jackson, MS 39216",
  });
  assert.equal(
    url,
    "https://www.google.com/maps/search/?api=1&query=Soul%C3%A9%20Coffee%20%2B%20Bubble%20Tea%2C%202943%20Old%20Canton%20Rd%2C%20Suite%20E%2C%20Jackson%2C%20MS%2039216",
  );
  assert.ok(!/[ &+#]/.test(url.split("query=")[1]));
});

test("every real spot gets a working directions link", () => {
  for (const spot of spotsFile.spots) {
    const query = new URL(directionsUrl(spot)).searchParams.get("query");
    assert.equal(query, `${spot.name}, ${spot.address}`);
  }
});

test("the checklist is saved under the key the plan names", () => {
  assert.equal(TRIED_STORAGE_KEY, "jw_food_tried_v1");
});

test("parseTried reads a saved list and shrugs off bad values", () => {
  assert.deepEqual(parseTried('["a","b"]'), ["a", "b"]);
  assert.deepEqual(parseTried('["a","a",3,null,"b"]'), ["a", "b"]);
  for (const bad of [null, undefined, "", "not json", '{"a":1}', "7"]) {
    assert.deepEqual(parseTried(bad), []);
  }
});

test("toggleTried adds an absent spot and removes a present one", () => {
  const start = ["a"];
  assert.deepEqual(toggleTried(start, "b"), ["a", "b"]);
  assert.deepEqual(toggleTried(start, "a"), []);
  assert.deepEqual(start, ["a"]);
});

test("countTried counts only spots on the given list", () => {
  assert.equal(countTried(["a", "c", "z"], ["a", "b", "c"]), 2);
  assert.equal(countTried([], ["a"]), 0);
});

test("a shared spot marked tried counts on every list it is on", () => {
  const [, lists] = fixture();
  const idsOn = (slug) => lists.lists.find((l) => l.slug === slug).entries.map((e) => e.spot);
  const shared = toggleTried([], "spot-9");
  assert.equal(countTried(shared, idsOn("alpha")), 1);
  assert.equal(countTried(shared, idsOn("beta")), 1);
  const alphaOnly = toggleTried([], "spot-7");
  assert.equal(countTried(alphaOnly, idsOn("alpha")), 1);
  assert.equal(countTried(alphaOnly, idsOn("beta")), 0);
});
