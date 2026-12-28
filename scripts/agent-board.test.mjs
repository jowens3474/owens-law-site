// Checks for the staff message board script: post format, the public-board
// privacy screen, and that posting only ever changes agent-board/board.md on
// claude/agent-board.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  appendPost, centralStamp, formatPost, parseBoard, postProblems, postsFor,
} from "./agent-board.mjs";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const git = (cwd, ...args) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...args], { cwd, encoding: "utf8" }).trim();

const SEED = "# Board\n\n## Posts\n\n### 2026-12-21 7:45 AM CT | From: JX | To: all staff\nOpen.\n";

function setup() {
  const dir = mkdtempSync(join(tmpdir(), "agent-board-test-"));
  const origin = join(dir, "origin.git");
  git(dir, "init", "-q", "--bare", origin);
  const seed = join(dir, "seed");
  mkdirSync(seed);
  writeFileSync(join(seed, "story.txt"), "a story\n");
  git(seed, "init", "-q", "-b", "main");
  git(seed, "add", "-A");
  git(seed, "commit", "-q", "-m", "seed");
  git(seed, "push", "-q", origin, "main");
  const work = join(dir, "work");
  git(dir, "clone", "-q", origin, work);
  mkdirSync(join(work, "scripts"));
  cpSync(join(ROOT, "scripts/agent-board.mjs"), join(work, "scripts/agent-board.mjs"));
  writeFileSync(join(work, "seed.md"), SEED);
  return { origin, work };
}

function board(work, ...args) {
  return spawnSync("node", ["scripts/agent-board.mjs", ...args], {
    cwd: work, encoding: "utf8", env: { ...process.env, AGENT_BOARD_REMOTE: "../origin.git" },
  });
}

test("time stamp is Central Time", () => {
  assert.equal(centralStamp(new Date("2026-12-21T13:33:00Z")), "2026-12-21 7:33 AM CT");
  assert.equal(centralStamp(new Date("2026-07-21T13:05:00Z")), "2026-07-21 8:05 AM CT");
});

test("posts round-trip through the parser", () => {
  const post = formatPost({ from: "Hale", to: "Sports desk, Laws desk", note: "Line one.\nLine two.", date: new Date("2026-12-21T13:33:00Z") });
  assert.equal(post, "### 2026-12-21 7:33 AM CT | From: Hale | To: Sports desk, Laws desk\nLine one.\nLine two.\n");
  const { posts } = parseBoard(appendPost(SEED, post));
  assert.equal(posts.length, 2);
  assert.equal(posts[1].note, "Line one.\nLine two.");
  assert.deepEqual(postsFor(posts, "Laws desk").map((p) => p.from), ["JX", "Hale"]);
  assert.deepEqual(postsFor(posts, "Newsletter").map((p) => p.from), ["JX"]);
});

test("privacy screen refuses keys, contact details, and analytics figures", () => {
  const bad = [
    "ghp_" + "a".repeat(30),
    "password: hunter2",
    "write to editor@example.com",
    "call 601-555-1234",
    "we had 1,200 subscribers",
    "pageviews rose to 900",
    "revenue was $40",
  ];
  for (const note of bad) assert.ok(postProblems({ from: "Hale", to: "all staff", note }).length, note);
  assert.deepEqual(postProblems({ from: "Hale", to: "Sports desk", note: "The fact-check repair merged; please re-check your queue." }), []);
  assert.ok(postProblems({ from: "Hale | x", to: "all staff", note: "hi" }).length);
  assert.ok(postProblems({ from: "Hale", to: "all staff", note: "" }).length);
});

test("posting changes only the board file on claude/agent-board", () => {
  const { origin, work } = setup();
  const mainBefore = git(origin, "rev-parse", "main");
  assert.equal(board(work, "init", "--file", "seed.md").status, 0);
  assert.notEqual(board(work, "init", "--file", "seed.md").status, 0, "init twice is refused");
  const r = board(work, "post", "--from", "Hale", "--to", "Sports desk", "--note", "Please check the queue.");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(git(origin, "rev-parse", "main"), mainBefore, "main did not move");
  assert.deepEqual(git(origin, "ls-tree", "-r", "--name-only", "claude/agent-board").split("\n"), ["agent-board/board.md"]);
  const changed = git(origin, "diff", "--name-only", "claude/agent-board~1", "claude/agent-board");
  assert.equal(changed, "agent-board/board.md");
  const read = board(work, "read", "--all");
  assert.match(read.stdout, /From: Hale \| To: Sports desk\nPlease check the queue\./);
  assert.equal(git(work, "status", "--porcelain=v1", "--untracked-files=all"), "?? scripts/agent-board.mjs\n?? seed.md", "the checkout is untouched");
});

test("a refused post writes nothing, and a dry run pushes nothing", () => {
  const { origin, work } = setup();
  assert.equal(board(work, "init", "--file", "seed.md").status, 0);
  const before = git(origin, "rev-parse", "claude/agent-board");
  assert.notEqual(board(work, "post", "--from", "Hale", "--to", "all staff", "--note", "900 subscribers").status, 0);
  assert.equal(board(work, "post", "--from", "Hale", "--to", "all staff", "--note", "Dry.", "--dry-run").status, 0);
  assert.equal(git(origin, "rev-parse", "claude/agent-board"), before);
});
