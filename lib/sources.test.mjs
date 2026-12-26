import assert from "node:assert";
import { buildSources } from "./sources.ts";
import { linkify } from "./linkify.ts";

// empty
assert.deepEqual(buildSources([], []), []);

// outlets only, in given order, href optional
{
  const r = buildSources([], [{ name: "AP", url: "https://mississippitoday.org" }, { name: "Local" }]);
  assert.deepEqual(r.map((s) => s.label), ["AP", "Local"]);
  assert.equal(r[0].href, "https://mississippitoday.org");
  assert.equal(r[1].href, undefined);
  assert.deepEqual(r.map((s) => s.key), ["o:AP", "o:Local"]);
}

// duplicate URL variants appear once
{
  const r = buildSources(
    ["https://a.com/x", "https://a.com/x/", "https://a.com/x#top"],
    [],
  );
  assert.equal(r.length, 1);
  assert.equal(r[0].key, "u:https://a.com/x");
}

// first-seen order
assert.deepEqual(
  buildSources(["https://b.com/1", "https://a.com/1"], []).map((s) => s.label),
  ["b.com", "a.com"],
);

// same host is numbered, www stripped
assert.deepEqual(
  buildSources(["https://www.jacksonms.gov/1", "https://jacksonms.gov/2", "https://jacksonms.gov/3"], []).map((s) => s.label),
  ["jacksonms.gov", "jacksonms.gov (2)", "jacksonms.gov (3)"],
);

// own host excluded
assert.deepEqual(
  buildSources(["https://www.thejacksonwire.com/x", "https://jxnwater.com/y"], [], "thejacksonwire.com").map((s) => s.label),
  ["jxnwater.com"],
);

// outlet dropped when its host is already linked
{
  const r = buildSources(
    ["https://mississippitoday.org/story"],
    [{ name: "AP", url: "https://mississippitoday.org" }, { name: "Reuters", url: "https://magnoliatribune.com" }],
  );
  assert.deepEqual(r.map((s) => s.label), ["mississippitoday.org", "Reuters"]);
}

// malformed href skipped
assert.deepEqual(buildSources(["http://", "not a url", "https://msdh.ms.gov"], []).map((s) => s.label), ["msdh.ms.gov"]);

// integrated through linkify
{
  const text = "See https://a.com/doc. (https://b.com/x) and https://a.com/doc again.";
  const hrefs = linkify(text).flatMap((s) => (s.href ? [s.href] : []));
  assert.deepEqual(buildSources(hrefs, []).map((s) => s.label), ["a.com", "b.com"]);
}

console.log("sources: ok");
