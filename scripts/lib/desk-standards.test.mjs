// Tests for the source-link standard.
// Run: node --test scripts/lib/desk-standards.test.mjs
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MAX_NOTE_SOURCES, acceptedSources, sourceNote, seenUrls, pushRejection, reportWarnings, LONGER_FEEDBACK } from "./desk-standards.mjs";
import { linkify } from "../../lib/linkify.ts";

const AGENDA = "https://www.jacksonms.gov/agenda/1.pdf";

test("an https address a tool returned is accepted, in the tool's form", () => {
  assert.deepEqual(acceptedSources([AGENDA], [AGENDA]), [AGENDA]);
  assert.deepEqual(acceptedSources(["https://jacksonms.gov/agenda/1.pdf/"], [AGENDA]), [AGENDA]);
});

test("unseen, non-https, credentialed and unparseable addresses are rejected", () => {
  const bad = [
    "http://psc.ms.gov/docket/9",
    "javascript:alert(1)",
    "data:text/html,x",
    "mailto:a@b.gov",
    "ftp://b.gov/x",
    "https://user:pw@a.gov/x",
    "https://",
    "https://a.gov/x y",
    "the city agenda",
    "https://a.gov/ends.",
    7,
  ];
  // Rejected even when a tool returned them.
  assert.deepEqual(acceptedSources(bad, bad), []);
  assert.deepEqual(acceptedSources(["https://invented.gov/x"], [AGENDA]), []);
  assert.deepEqual(acceptedSources(["https://a.gov/doc?id=999"], ["https://a.gov/doc?id=1"]), []);
  assert.deepEqual(acceptedSources(undefined, [AGENDA]), []);
  assert.deepEqual(acceptedSources([], [AGENDA]), []);
});

test("query strings are kept, repeats dropped and the list capped", () => {
  const many = Array.from({ length: 12 }, (_, i) => `https://a.gov/doc?id=${i}&utm_source=x`);
  const got = acceptedSources([many[0], ...many], many);
  assert.equal(got.length, MAX_NOTE_SOURCES);
  assert.deepEqual(got, many.slice(0, MAX_NOTE_SOURCES));
});

test("the note lists the addresses and keeps an existing note", () => {
  assert.equal(sourceNote([AGENDA, "https://b.gov/y"]), `Sources: ${AGENDA}; https://b.gov/y`);
  assert.equal(sourceNote([AGENDA], "Correction: the vote was 5 to 2."), `Correction: the vote was 5 to 2. Sources: ${AGENDA}`);
  assert.equal(sourceNote([], "Kept."), "Kept.");
  assert.equal(sourceNote([]), "");
});

test("the article page links every published address whole", () => {
  const urls = acceptedSources(
    ["https://a.gov/the mayor", "https://a.gov/the-mayor's-budget.pdf", "https://a.gov/wiki/Bond_(finance)", "https://a.gov/?q=1"],
    ["https://a.gov/the-mayor's-budget.pdf", "https://a.gov/wiki/Bond_(finance)", "https://a.gov/?q=1"],
  );
  assert.equal(urls.length, 3);
  assert.deepEqual(linkify(sourceNote(urls)).flatMap((s) => (s.href ? [s.href] : [])), urls);
});

const call = (id, name, args) => ({ id, function: { name, arguments: typeof args === "string" ? args : JSON.stringify(args) } });
const reply = (id, content) => ({ role: "tool", tool_call_id: id, content });
const DATA = new Set(["local_feeds", "news_feed", "jackson_meetings"]);

test("seen addresses are search results, successful fetches and data tool links", () => {
  const seen = seenUrls(
    [
      {
        role: "assistant",
        tool_calls: [
          call("s", "web_search", { query: "agenda" }),
          call("f", "fetch_url", { url: "https://psc.ms.gov/docket/9" }),
          call("x", "fetch_url", { url: "https://failed.gov/pdf" }),
          call("d", "local_feeds", {}),
        ],
      },
      reply("s", "[1] Agenda\nURL: https://a.gov/agenda\nSee https://quoted.gov/in-snippet\n\n(source: tavily)"),
      reply("f", "[html]\nA page mentioning https://mentioned.gov/x"),
      reply("x", "Fetch failed: HTTP 404"),
      reply("d", "- 2026-12-28 | Notice | https://b.gov/notice.\n(see https://c.gov/list)"),
    ],
    DATA,
  );
  assert.deepEqual([...seen].sort(), ["https://a.gov/agenda", "https://b.gov/notice", "https://c.gov/list", "https://psc.ms.gov/docket/9"]);
});

test("a link inside document text a data tool quotes is not seen", () => {
  const seen = seenUrls(
    [
      { role: "assistant", tool_calls: [call("h", "hinds_supervisors", {})] },
      reply(
        "h",
        "Hinds County Board of Supervisors meetings:\n- 2026-12-21 minutes | https://hinds.gov/minutes-1221.pdf\n\nNewest readable minutes (2026-12-21 minutes):\nSee https://planted.example/x for details.",
      ),
    ],
    new Set(["hinds_supervisors"]),
  );
  assert.deepEqual([...seen], ["https://hinds.gov/minutes-1221.pdf"]);
});

test("a fetch that was never run is not seen", () => {
  const msg = { role: "assistant", tool_calls: [call("p", "publish_article", {}), call("f", "fetch_url", { url: "https://invented.gov/x" })] };
  const messages = [];
  pushRejection(messages, msg, msg.tool_calls[0], "Not published yet.");
  assert.equal(seenUrls(messages, DATA).size, 0);
});

test("failures, echoes of the model's own input and the publish call add nothing", () => {
  const bad = "https://invented.gov/x";
  const seen = seenUrls(
    [
      {
        role: "assistant",
        tool_calls: [
          call("u", "made_up_tool", {}),
          call("j", "fetch_url", `{"url": "${bad}"`),
          call("w", "web_search", { query: bad }),
          call("n", "news_feed", { query: bad }),
          call("m", "jackson_meetings", {}),
          call("p", "publish_article", { sources: [bad] }),
        ],
      },
      reply("u", `Unknown tool: ${bad}`),
      reply("j", `Error parsing arguments: ${bad}`),
      reply("w", `Web search is unavailable right now for "${bad}".\n\n- https://psc.ms.gov/ (portal)`),
      reply("n", `Google News headlines for "${bad}" (last 1d):`),
      reply("m", "jackson_meetings unavailable: x. Fall back to fetch_url https://www.jacksonms.gov/meetings/"),
      reply("p", `Not published: ${bad}`),
    ],
    DATA,
  );
  assert.equal(seen.size, 0);
});

test("a rejection answers every tool call in the message", () => {
  const msg = { role: "assistant", tool_calls: [{ id: "a" }, { id: "b" }] };
  const messages = [];
  pushRejection(messages, msg, { id: "b" }, "fix it");
  assert.equal(messages[0], msg);
  assert.deepEqual(messages.slice(1).map((m) => m.tool_call_id), ["a", "b"]);
  assert.equal(messages[2].content, "fix it");
  assert.notEqual(messages[1].content, "fix it");
});

test("warnings are logged, followed once by the feedback line, and added to the run summary", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "desk-warn-"));
  const file = join(dir, "summary.md");
  const before = process.env.GITHUB_STEP_SUMMARY;
  process.env.GITHUB_STEP_SUMMARY = file;
  const log = t.mock.method(console, "log", () => {});
  try {
    reportWarnings("sports-desk", [], [LONGER_FEEDBACK]);
    assert.equal(log.mock.callCount(), 0);
    reportWarnings("sports-desk", ["first", "second"], [LONGER_FEEDBACK]);
    assert.deepEqual(log.mock.calls.map((c) => c.arguments[0]), [
      "[sports-desk] warning (published anyway): first",
      "[sports-desk] warning (published anyway): second",
      "[sports-desk] Feedback for next time: Great job. Next one, make it longer.",
    ]);
    assert.match(readFileSync(file, "utf8"), /## Warnings \(published anyway\)\n\n- warning \(published anyway\): first\n[\s\S]*- Feedback for next time/);
  } finally {
    if (before === undefined) delete process.env.GITHUB_STEP_SUMMARY;
    else process.env.GITHUB_STEP_SUMMARY = before;
    rmSync(dir, { recursive: true, force: true });
  }
});
