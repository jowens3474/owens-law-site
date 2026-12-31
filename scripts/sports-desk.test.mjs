// Tests for the sports desk's strategy rules: the angle field, the
// off-strategy headline check, the writer's instructions and the no-story path.
// Run: node --test scripts/sports-desk.test.mjs
//
// The desk runs main() when imported, so these run it as a subprocess against
// a stand-in model on loopback and read what it was sent.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath, pathToFileURL } from "node:url";
import { dirname, resolve, join } from "node:path";
import { ANGLES, offStrategyKind, strategyProblems, draftProblems, STORY_SCHOOLS } from "./lib/sports-desk-checks.mjs";
import { RECORDS_ONLY_RULE } from "./lib/records-only.mjs";

const story = (over) => ({ title: "Jackson State Sets Its Athletics Budget", dek: "", school: "Jackson State", angle: "money", ...over });

test("the angle list is fixed", () => {
  assert.deepEqual(ANGLES, ["money", "business", "education", "governance", "jsu"]);
  assert.ok(STORY_SCHOOLS.includes("Jackson State"));
});

test("a missing or unlisted angle is rejected", () => {
  for (const angle of [undefined, "", "recap", "Money"]) {
    assert.ok(strategyProblems(story({ angle })).some((p) => /angle must be one of/.test(p)), String(angle));
  }
  for (const angle of ANGLES) assert.deepEqual(strategyProblems(story({ angle })), [], angle);
});

test("Ole Miss and Mississippi State need an institutional angle", () => {
  for (const school of ["Ole Miss", "Mississippi State", "Southern Miss"]) {
    const s = story({ school, title: `${school} Sets Its Athletics Budget` });
    assert.ok(strategyProblems({ ...s, angle: "jsu" }).some((p) => /only for Jackson State/.test(p)), school);
    for (const angle of ["money", "business", "education", "governance"]) assert.deepEqual(strategyProblems({ ...s, angle }), []);
  }
  // Labelling an Ole Miss story as Jackson State's does not get it through.
  assert.ok(strategyProblems(story({ angle: "jsu", title: "Ole Miss Sets Its Athletics Budget" })).some((p) => /only for Jackson State/.test(p)));
});

test("off-strategy headlines are rejected whatever the angle says", () => {
  const off = [
    "No. 19 Ole Miss Takes Five-Game Win Streak to Biloxi to Face Southern Miss",
    "Ole Miss's Top OC Target Stays at Texas State; Golding's Search Nears His Own Deadline",
    "Mississippi State's Jett Jefferson Plans to Enter Transfer Portal",
    "Ole Miss Scouting Director Jake Sugarman Leaves for Western Michigan GM Job",
    "Ole Miss Is Replacing Both Coordinators at Once, and the Las Vegas Bowl Comes First",
    "Ole Miss Beats LSU 45-10",
    "Mississippi State Adds Two Commits on Signing Day",
    "Mississippi State Women Preview the SEC Opener",
    "Ole Miss Lands Five-Star Quarterback",
  ];
  for (const title of off) {
    assert.notEqual(offStrategyKind(title), "", title);
    for (const angle of ["money", "governance"]) {
      assert.ok(strategyProblems(story({ school: "Ole Miss", title, angle })).some((p) => /reads as/.test(p)), title);
    }
  }
  assert.notEqual(offStrategyKind("Rebels Return Home", "Ole Miss takes on Memphis on Saturday."), "");
});

test("institutional and Jackson State headlines pass", () => {
  const on = [
    "Mississippi State's $7.5 Million for Kamario Taylor: What Is Public, What Is Not",
    "Protect College Sports Act Clears Congress: What It Means for Mississippi State and Ole Miss",
    "Jackson State Asks Legislature for $19 Million for Stadium Safety",
    "Jackson State Hires a New Offensive Coordinator",
    "JSU Faces Alcorn State With the SWAC East on the Line",
    "Ole Miss Coach's Contract and Buyout Go to the IHL Board",
    "Ole Miss, 6-3, Moves to Sunday After FAA Ground Stop",
  ];
  for (const title of on) assert.equal(offStrategyKind(title), "", title);
});

test("draftProblems runs the strategy checks", () => {
  const draft = { ...story({ school: "Ole Miss", title: "Mississippi State's Jett Jefferson Plans to Enter Transfer Portal" }), angle: undefined };
  const problems = draftProblems(draft, { sourceTexts: [], readUrls: [], schedules: [], recentSportsTitles: [], today: "2026-12-28" });
  assert.ok(problems.some((p) => /angle must be one of/.test(p)));
  assert.ok(problems.some((p) => /transfer portal news/.test(p)));
});

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, "..");

// Preload for the subprocess: any host other than loopback fails at once, so
// the test never touches outside services.
const BLOCK_NETWORK = `
import https from "node:https";
import http from "node:http";
const local = (h) => h === "127.0.0.1" || h === "localhost";
const hostOf = (a) =>
  typeof a === "string" || a instanceof URL ? new URL(a).hostname : a?.url ? new URL(a.url).hostname : a?.hostname || a?.host || "localhost";
const check = (a) => {
  if (!local(hostOf(a))) throw new Error("network blocked in test: " + hostOf(a));
};
for (const mod of [https, http]) {
  for (const name of ["get", "request"]) {
    const real = mod[name];
    mod[name] = function (...args) {
      check(args[0]);
      return real.apply(this, args);
    };
  }
}
const realFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  check(input);
  return realFetch(input, init);
};
`;

/** A dry run of the desk against a model that answers with `reply(n)`. */
async function runDesk(reply) {
  const requests = [];
  const server = createServer((req, res) => {
    let raw = "";
    req.on("data", (d) => (raw += d));
    req.on("end", () => {
      requests.push(JSON.parse(raw));
      const message = reply(requests.length);
      res.setHeader("content-type", "application/json");
      res.end(
        JSON.stringify({
          id: "stub",
          object: "chat.completion",
          created: 0,
          model: "stub",
          choices: [{ index: 0, finish_reason: message.tool_calls ? "tool_calls" : "stop", message }],
          usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
        }),
      );
    });
  });
  await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
  const dir = mkdtempSync(join(tmpdir(), "sports-desk-test-"));
  try {
    const preload = join(dir, "block-network.mjs");
    writeFileSync(preload, BLOCK_NETWORK);
    const env = {
      ...process.env,
      TAVILY_API_KEY: "",
      BRAVE_API_KEY: "",
      PRESS_TRANSCRIPTS_DIR: "",
      GITHUB_STEP_SUMMARY: "",
      DEEPSEEK_API_KEY: "stub-key",
      DEEPSEEK_BASE_URL: `http://127.0.0.1:${server.address().port}`,
      // Skips the type check and every write, commit and push.
      DRY_RUN: "1",
    };
    const child = spawn(process.execPath, ["--import", pathToFileURL(preload).href, join(HERE, "sports-desk.mjs")], {
      cwd: ROOT,
      env,
      timeout: 60000,
    });
    let out = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (out += d));
    const code = await new Promise((done) => child.on("close", done));
    return { code, out, requests };
  } finally {
    server.closeAllConnections();
    await new Promise((ok) => server.close(ok));
    rmSync(dir, { recursive: true, force: true });
  }
}

const say = (content) => ({ role: "assistant", content });
const submit = (args) => ({
  role: "assistant",
  content: null,
  tool_calls: [{ id: "call-1", type: "function", function: { name: "publish_sports_article", arguments: JSON.stringify(args) } }],
});
const posts = () => readFileSync(resolve(ROOT, "lib/posts.ts"), "utf8");

test("NO_ARTICLE exits 0 and publishes nothing; the writer was told the strategy", async () => {
  const before = posts();
  const { code, out, requests } = await runDesk(() => say("NO_ARTICLE"));
  assert.equal(code, 0, out);
  assert.match(out, /no story today/);
  assert.doesNotMatch(out, /Published|Drafted:|FAILED/);
  assert.equal(posts(), before);

  const { messages, tools } = requests[0];
  const [system, user] = messages.map((m) => m.content);
  assert.match(system, /Jackson State University comes first/);
  assert.match(system, /qualify ONLY where a story intersects/);
  assert.match(system, /NOT the beat: game previews, game recaps, recruiting, transfer-portal news and coaching or staff moves/);
  assert.doesNotMatch(system, /Core: Ole Miss|Ole Miss and Mississippi State news beats|On a game day/);
  assert.match(user, /Steps: news_feed for "Jackson State"/);
  assert.doesNotMatch(user, /news_feed for "Ole Miss"|take the biggest news/);
  const publish = tools.find((t) => t.function.name === "publish_sports_article").function.parameters;
  assert.ok(publish.required.includes("angle"));
  assert.deepEqual(publish.properties.angle.enum, ANGLES);
});

test("the writer's instructions carry the records-only rule", async () => {
  const { code, out, requests } = await runDesk(() => say("NO_ARTICLE"));
  assert.equal(code, 0, out);
  assert.ok(requests[0].messages[0].content.includes(RECORDS_ONLY_RULE));
});

test("an off-strategy draft is sent back, and the model can then skip the day", async () => {
  const before = posts();
  const draft = { title: "Mississippi State's Jett Jefferson Plans to Enter Transfer Portal", school: "Mississippi State", angle: "money", body: ["x"] };
  const { code, out, requests } = await runDesk((n) => (n === 1 ? submit(draft) : say("NO_ARTICLE.")));
  assert.equal(code, 0, out);
  assert.match(requests[1].messages.at(-1).content, /Not published yet[\s\S]*reads as transfer portal news/);
  assert.equal(posts(), before);
});

test("a short draft with a real problem is sent back with the length note marked optional", async () => {
  const draft = { title: "Ole Miss Beats LSU 45-10", school: "Ole Miss", body: ["x"] };
  const { requests } = await runDesk((n) => (n === 1 ? submit(draft) : say("NO_ARTICLE")));
  const [required, optional] = requests[1].messages.at(-1).content.split("Not required, but worth fixing while you are at it:");
  assert.doesNotMatch(required, /short of the usual minimum/);
  assert.match(optional, /1 words, short of the usual minimum of 400/);
});

test("an off-strategy draft that is never fixed is not published", async () => {
  const before = posts();
  const draft = { title: "Ole Miss Beats LSU 45-10", school: "Ole Miss", body: ["x"] };
  const { out, requests } = await runDesk(() => submit(draft));
  assert.equal(requests.length, 3);
  assert.match(out, /draft failed its checks, not published/);
  assert.doesNotMatch(out, /would publish|Drafted:/);
  assert.equal(posts(), before);
});
