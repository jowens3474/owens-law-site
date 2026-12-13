// End-to-end check of the Assignments workflow's step against a local stand-in
// for GitHub: whatever the batch says, the only thing that can reach main is a
// commit changing the one desk list.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const FILES = ["scripts/assignments-handoff.sh", "scripts/apply-assignments.mjs", "scripts/lib/assignment-intake.mjs", "scripts/lib/assignments.mjs"];
const git = (cwd, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd, encoding: "utf8" }).trim();

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "handoff-"));
  const origin = join(dir, "origin.git");
  git(dir, "init", "-q", "--bare", origin);
  const seed = join(dir, "seed");
  mkdirSync(join(seed, "data"), { recursive: true });
  for (const f of FILES) {
    mkdirSync(dirname(join(seed, f)), { recursive: true });
    cpSync(join(ROOT, f), join(seed, f));
  }
  mkdirSync(join(seed, ".github", "workflows"), { recursive: true });
  writeFileSync(join(seed, ".github", "workflows", "desk.yml"), "name: desk\n");
  writeFileSync(join(seed, "data", "assignments.json"), '[\n  {"id": "e1", "topic": "Editor item"}\n]\n');
  writeFileSync(join(seed, "data", "sports-assignments.json"), "[]\n");
  git(seed, "init", "-q", "-b", "main");
  git(seed, "add", "-A");
  git(seed, "commit", "-q", "-m", "seed");
  git(seed, "push", "-q", origin, "main");
  const work = join(dir, "work");
  git(dir, "clone", "-q", "-b", "main", origin, work);
  return { origin, work };
}

function handoff(work, list, items) {
  return spawnSync("bash", ["scripts/assignments-handoff.sh"], {
    cwd: work,
    encoding: "utf8",
    env: { ...process.env, ASSIGNMENT_LIST: list, ASSIGNMENT_ITEMS: items },
  });
}

test("the workflow: issue-opened only, owner only, exact titles, inputs never in shell text", () => {
  const yml = readFileSync(join(ROOT, ".github", "workflows", "assignments.yml"), "utf8");
  const code = yml.split("\n").filter((l) => !/^\s*#/.test(l)).join("\n");
  assert.match(code, /^on:\n {2}issues:\n {4}types: \[opened\]\n\n/m);
  assert.doesNotMatch(code, /^\s{2}(push|pull_request\w*|schedule|workflow_run|workflow_dispatch|repository_dispatch|issue_comment):/m);
  assert.match(code, /^permissions:\n {2}contents: write\n {2}issues: write\n\n/m);
  assert.equal((code.match(/permissions:/g) ?? []).length, 1, "no job-level permissions");
  assert.match(code, /github\.event\.issue\.user\.login == github\.repository_owner &&/);
  assert.match(code, /github\.event\.issue\.author_association == 'OWNER' &&/);
  assert.match(code, /github\.event\.issue\.title == 'Assignments: news' \|\| github\.event\.issue\.title == 'Assignments: sports'/);
  const runs = [...code.matchAll(/^\s+run: (.*)$/gm)].map((m) => m[1]);
  assert.deepEqual(runs, ["bash scripts/assignments-handoff.sh", "bash scripts/assignments-close-issue.sh"]);
  assert.doesNotMatch(code, /run: [|>]/, "no multi-line shell");
  for (const line of code.split("\n")) if (/^\s+run: /.test(line)) assert.doesNotMatch(line, /\$\{\{/);
});

test("other workflows in this repository: none runs on issue events", () => {
  for (const f of readdirSync(join(ROOT, ".github", "workflows"))) {
    if (f === "assignments.yml") continue;
    const text = readFileSync(join(ROOT, ".github", "workflows", f), "utf8");
    const on = /^(?:on|"on"|'on'|true):[^\n]*\n((?:[ \t#].*\n|\n)*)/m.exec(text);
    assert.ok(on, `${f}: no on: block found`);
    assert.doesNotMatch(on[0], /\b(issues|issue_comment)\b/, f);
  }
});

test("the issue title picks the list; any other title is refused", () => {
  const { origin, work } = setup();
  const before = git(origin, "rev-parse", "main");
  const run = (title) =>
    spawnSync("bash", ["scripts/assignments-handoff.sh"], {
      cwd: work,
      encoding: "utf8",
      env: { ...process.env, ASSIGNMENT_LIST: "", ASSIGNMENT_TITLE: title, ASSIGNMENT_ITEMS: "[]" },
    });
  assert.notEqual(run("Assignments: ../x").status, 0);
  assert.notEqual(run("assignments: news").status, 0);
  assert.equal(git(origin, "rev-parse", "main"), before);
  const r = run("Assignments: sports");
  assert.equal(r.status, 0, r.stderr);
});

const today = new Date().toISOString().slice(0, 10).replaceAll("-", "");

test("a valid batch commits exactly one file to main", () => {
  const { origin, work } = setup();
  const items = JSON.stringify([{ id: `cos-${today}-jsu`, topic: "JSU facilities request", sources: ["https://www.jsums.edu/"] }]);
  const r = handoff(work, "news", items);
  assert.equal(r.status, 0, r.stderr + r.stdout);
  assert.equal(git(origin, "log", "-1", "--format=%s", "main"), "Assignments: Chief of Staff updated the news desk list");
  assert.equal(git(origin, "diff", "--name-only", "main~1", "main"), "data/assignments.json");
  const list = JSON.parse(git(origin, "show", "main:data/assignments.json"));
  assert.deepEqual(list.map((i) => i.id), ["e1", `cos-${today}-jsu`]);
});

test("hostile batches change nothing on main", () => {
  const { origin, work } = setup();
  const before = git(origin, "rev-parse", "main");
  const hostile = [
    ["news", JSON.stringify([{ id: `cos-${today}-x`, topic: "t", path: ".github/workflows/desk.yml" }])],
    ["news", JSON.stringify([{ id: "../../.github/workflows/desk", topic: "t" }])],
    ["news", JSON.stringify([{ id: `cos-${today}-x`, topic: "$(touch pwned)\u0007" }])],
    ["../.github/workflows/desk.yml", "[]"],
    ["news", "'; touch pwned; echo '"],
    ["news", "x".repeat(25000)],
  ];
  for (const [list, items] of hostile) {
    const r = handoff(work, list, items);
    assert.notEqual(r.status, 0, `accepted: ${list} ${items.slice(0, 60)}`);
  }
  assert.equal(git(origin, "rev-parse", "main"), before);
  assert.equal(spawnSync("test", ["-e", join(work, "pwned")]).status, 1);
});

test("shell text in a valid field is stored as text, never run", () => {
  const { origin, work } = setup();
  const r = handoff(work, "sports", JSON.stringify([{ id: `cos-${today}-y`, topic: "$(touch pwned) `touch pwned2`" }]));
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(origin, "diff", "--name-only", "main~1", "main"), "data/sports-assignments.json");
  assert.equal(spawnSync("test", ["-e", join(work, "pwned")]).status, 1);
  assert.equal(JSON.parse(git(origin, "show", "main:data/sports-assignments.json"))[0].topic, "$(touch pwned) `touch pwned2`");
});

test("if anything besides the list changes, nothing is committed", () => {
  const { origin, work } = setup();
  const before = git(origin, "rev-parse", "main");
  // Simulate a compromised apply step that also edits a workflow.
  const apply = join(work, "scripts", "apply-assignments.mjs");
  writeFileSync(apply, `${readFileSync(apply, "utf8")}\nimport { appendFileSync } from "node:fs"; appendFileSync(".github/workflows/desk.yml", "evil\\n");\n`);
  git(work, "commit", "-qam", "local tamper");
  git(work, "push", "-q", "origin", "HEAD:main");
  const tampered = git(origin, "rev-parse", "main");
  const r = handoff(work, "news", JSON.stringify([{ id: `cos-${today}-z`, topic: "t" }]));
  assert.notEqual(r.status, 0);
  assert.match(r.stdout + r.stderr, /Refusing to commit/);
  assert.equal(git(origin, "rev-parse", "main"), tampered, "nothing new pushed");
  assert.notEqual(before, tampered);
});
