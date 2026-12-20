import assert from "node:assert";
import { buildSources } from "./sources.ts";
import { linkify } from "./linkify.ts";

// empty
assert.deepEqual(buildSources([], []), []);

// outlets only, in given order, href optional
{
  const r = buildSources([], [{ name: "AP", url: "https://apnews.com" }, { name: "Local" }]);
  assert.deepEqual(r.map((s) => s.label), ["AP", "Local"]);
  assert.equal(r[0].href, "https://apnews.com");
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
  buildSources(["https://www.a.com/1", "https://a.com/2", "https://a.com/3"], []).map((s) => s.label),
  ["a.com", "a.com (2)", "a.com (3)"],
);

// own host excluded
assert.deepEqual(
  buildSources(["https://www.thejacksonwire.com/x", "https://c.com/y"], [], "thejacksonwire.com").map((s) => s.label),
  ["c.com"],
);

// outlet dropped when its host is already linked
{
  const r = buildSources(
    ["https://apnews.com/story"],
    [{ name: "AP", url: "https://apnews.com" }, { name: "Reuters", url: "https://reuters.com" }],
  );
  assert.deepEqual(r.map((s) => s.label), ["apnews.com", "Reuters"]);
}

// malformed href skipped
assert.deepEqual(buildSources(["http://", "not a url", "https://ok.com"], []).map((s) => s.label), ["ok.com"]);

// integrated through linkify
{
  const text = "See https://a.com/doc. (https://b.com/x) and https://a.com/doc again.";
  const hrefs = linkify(text).flatMap((s) => (s.href ? [s.href] : []));
  assert.deepEqual(buildSources(hrefs, []).map((s) => s.label), ["a.com", "b.com"]);
}

console.log("sources: ok");
