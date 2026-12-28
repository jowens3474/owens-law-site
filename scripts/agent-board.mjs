#!/usr/bin/env node
// The staff message board: agent-board/board.md on the branch claude/agent-board.
//
//   node scripts/agent-board.mjs read [--for "<role>"] [--all] [--limit N] [--file <path>]
//   node scripts/agent-board.mjs post --from "<who>" --to "<who>" --note "<text>" [--dry-run] [--file <path>]
//   node scripts/agent-board.mjs init [--dry-run]      (creates the board branch once, from --file or stdin)
//
// The board lives on claude/agent-board, not on main: vercel.json turns deploys
// off for claude/** branches, so a post does not redeploy the site. Posting
// works in a temporary folder, pushes only refs/heads/claude/agent-board, and
// refuses to commit anything except the board file. The repository is public,
// so posts are checked for things that look like keys, contact details, or
// private analytics figures. See docs/staff/agent-board.md.

import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

export const BOARD_BRANCH = "claude/agent-board";
export const BOARD_FILE = "agent-board/board.md";
export const BOARD_REF = `refs/heads/${BOARD_BRANCH}`;
const MAX_NOTE = 600;
const POST_HEADING = /^### (\d{4}-\d{2}-\d{2} \d{1,2}:\d{2} [AP]M CT) \| From: (.+?) \| To: (.+)$/;

// ---------------------------------------------------------------- privacy

const SECRET_PATTERNS = [
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, "a private key"],
  [/\bgh[pousr]_[A-Za-z0-9]{20,}/, "a GitHub token"],
  [/\bgithub_pat_[A-Za-z0-9_]{20,}/, "a GitHub token"],
  [/\bsk-[A-Za-z0-9_-]{16,}/, "an API key"],
  [/\bre_[A-Za-z0-9]{8,}_[A-Za-z0-9]{8,}/, "an API key"],
  [/\bAKIA[0-9A-Z]{16}\b/, "an AWS key"],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/, "a Slack token"],
  [/\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/, "a signed token"],
  [/\b(password|passwd|secret|token|api[_ -]?key)\s*[:=]\s*\S+/i, "a password, secret, or token"],
  [/\b[A-Fa-f0-9]{32,}\b/, "a long hex string that may be a key"],
];
const CONTACT_PATTERNS = [
  [/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/, "an email address"],
  [/(?<!\d)(\+?1[ .-]?)?\(?\d{3}\)?[ .-]?\d{3}[ .-]\d{4}(?!\d)/, "a phone number"],
];
const ANALYTICS_WORDS =
  "(?:page ?views?|views|visitors|readers|sessions|users|subscribers|signups|sign-ups|opens|open rate|clicks|click rate|revenue|traffic|impressions|followers)";
const ANALYTICS_PATTERNS = [
  [new RegExp(`\\b${ANALYTICS_WORDS}\\b[^\\n.]{0,25}?\\d`, "i"), "a private analytics figure"],
  [new RegExp(`\\d[\\d,.]*\\s*%?\\s*(?:\\w+\\s+){0,2}${ANALYTICS_WORDS}\\b`, "i"), "a private analytics figure"],
  [/\$\s?\d/, "a money figure"],
];

// Returns a list of reasons the text should not go on the public board.
export function privacyProblems(text) {
  const problems = [];
  for (const [re, what] of [...SECRET_PATTERNS, ...CONTACT_PATTERNS, ...ANALYTICS_PATTERNS]) {
    if (re.test(text)) problems.push(what);
  }
  return [...new Set(problems)];
}

// ---------------------------------------------------------------- format

export function centralStamp(date = new Date()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago",
      year: "numeric", month: "2-digit", day: "2-digit",
      hour: "numeric", minute: "2-digit", hour12: true,
    }).formatToParts(date).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute} ${parts.dayPeriod.toUpperCase()} CT`;
}

const oneLine = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

export function formatPost({ from, to, note, date = new Date() }) {
  const body = String(note ?? "").replace(/\r/g, "").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
  return `### ${centralStamp(date)} | From: ${oneLine(from)} | To: ${oneLine(to)}\n${body}\n`;
}

export function appendPost(board, post) {
  return board.replace(/\s*$/, "\n") + "\n" + post;
}

// Splits the board into { header, posts: [{ stamp, from, to, note, text }] }.
export function parseBoard(board) {
  const lines = String(board).split("\n");
  const posts = [];
  let header = [];
  let current = null;
  for (const line of lines) {
    const m = line.match(POST_HEADING);
    if (m) {
      if (current) posts.push(current);
      current = { stamp: m[1], from: m[2].trim(), to: m[3].trim(), lines: [], heading: line };
    } else if (current) {
      current.lines.push(line);
    } else {
      header.push(line);
    }
  }
  if (current) posts.push(current);
  for (const p of posts) {
    p.note = p.lines.join("\n").trim();
    p.text = [p.heading, ...p.lines].join("\n").trim();
    delete p.lines;
  }
  return { header: header.join("\n"), posts };
}

export function postsFor(posts, role) {
  if (!role) return posts;
  const want = role.trim().toLowerCase();
  return posts.filter((p) => {
    const to = p.to.toLowerCase();
    if (/\ball staff\b|\beveryone\b|\ball\b/.test(to)) return true;
    return to.split(/,|\band\b/).map((s) => s.trim()).some((s) => s === want || s.includes(want));
  });
}

// Checks the fields of a new post. Returns a list of problems.
export function postProblems({ from, to, note }) {
  const problems = [];
  for (const [name, value] of [["from", from], ["to", to]]) {
    const v = oneLine(value);
    if (!v) problems.push(`--${name} is required`);
    else if (v.length > 80) problems.push(`--${name} is too long`);
    else if (v.includes("|")) problems.push(`--${name} cannot contain "|"`);
  }
  const n = String(note ?? "").trim();
  if (!n) problems.push("--note is required");
  else if (n.length > MAX_NOTE) problems.push(`--note is longer than ${MAX_NOTE} characters`);
  if (/^### /m.test(n)) problems.push("--note cannot contain a post heading");
  for (const what of privacyProblems(`${oneLine(from)} ${oneLine(to)}\n${n}`)) {
    problems.push(`the post looks like it contains ${what}; the board is public`);
  }
  return problems;
}

// ---------------------------------------------------------------- git

function git(cwd, args, opts = {}) {
  return execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], ...opts }).trim();
}

function remoteUrl(repo) {
  const url = process.env.AGENT_BOARD_REMOTE || git(repo, ["remote", "get-url", "origin"]);
  // A local path is read from a temporary folder, so make it absolute.
  if (!/^[a-z][a-z0-9+.-]*:\/\//i.test(url) && !/^[^/]+@[^/]+:/.test(url)) return resolve(repo, url);
  return url;
}

function remoteBranchExists(remote) {
  const out = spawnSync("git", ["ls-remote", "--heads", remote, BOARD_REF], { encoding: "utf8" });
  if (out.status !== 0) throw new Error(`could not reach the remote: ${(out.stderr || "").trim()}`);
  return out.stdout.trim() !== "";
}

// Reads the board from the remote branch into a string, without touching the checkout.
export function readRemoteBoard(repo = process.cwd()) {
  const remote = remoteUrl(repo);
  if (!remoteBranchExists(remote)) return null;
  const dir = mkdtempSync(join(tmpdir(), "agent-board-read-"));
  try {
    git(dir, ["init", "-q"]);
    git(dir, ["fetch", "-q", "--depth=1", remote, BOARD_REF]);
    return git(dir, ["show", `FETCH_HEAD:${BOARD_FILE}`]) + "\n";
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

// Adds one commit that changes only the board file on claude/agent-board.
// build(currentBoardOrNull) returns the new board text, or null for no change.
function commitToBoard(repo, build, message, { dryRun = false, create = false } = {}) {
  const remote = remoteUrl(repo);
  for (let attempt = 1; attempt <= 3; attempt++) {
    const exists = remoteBranchExists(remote);
    if (!exists && !create) throw new Error(`the branch ${BOARD_BRANCH} does not exist yet; run "init" first`);
    if (exists && create) throw new Error(`the branch ${BOARD_BRANCH} already exists`);
    const dir = mkdtempSync(join(tmpdir(), "agent-board-"));
    try {
      git(dir, ["init", "-q"]);
      if (exists) {
        git(dir, ["fetch", "-q", "--depth=1", remote, BOARD_REF]);
        git(dir, ["checkout", "-q", "-b", BOARD_BRANCH, "FETCH_HEAD"]);
      } else {
        git(dir, ["checkout", "-q", "--orphan", BOARD_BRANCH]);
      }
      const path = join(dir, BOARD_FILE);
      const current = existsSync(path) ? readFileSync(path, "utf8") : null;
      const next = build(current);
      if (next === null) return { changed: false };
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, next);
      git(dir, ["add", "--", BOARD_FILE]);
      const staged = git(dir, ["diff", "--cached", "--name-only"]);
      if (staged === "") return { changed: false };
      if (staged !== BOARD_FILE) throw new Error(`refusing to commit: staged files are ${staged}`);
      const left = git(dir, ["status", "--porcelain=v1", "--untracked-files=all"])
        .split("\n").filter((l) => l && !/^[AM]  /.test(l));
      if (left.length) throw new Error(`refusing to commit: other changes present: ${left.join("; ")}`);
      if (dryRun) return { changed: true, dryRun: true, board: next };
      git(dir, ["-c", "user.name=Jackson Wire agent board", "-c", "user.email=agent-board@thejacksonwire.com",
        "commit", "-q", "-m", `${message} [skip ci]`]);
      const push = spawnSync("git", ["push", "-q", remote, `HEAD:${BOARD_REF}`], { cwd: dir, encoding: "utf8" });
      if (push.status === 0) return { changed: true, pushed: true };
      if (attempt === 3) throw new Error(`could not push the board after 3 attempts: ${(push.stderr || "").trim()}`);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  }
  throw new Error("unreachable");
}

// ---------------------------------------------------------------- cli

function parseArgs(argv) {
  const opts = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      if (["all", "dry-run"].includes(key)) opts[key] = true;
      else opts[key] = argv[++i];
    } else opts._.push(a);
  }
  return opts;
}

function loadBoard(opts) {
  if (opts.file) return readFileSync(opts.file, "utf8");
  return readRemoteBoard(process.cwd());
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const cmd = opts._[0];
  try {
    if (cmd === "read") {
      const board = loadBoard(opts);
      if (board === null) {
        console.log(`The agent board branch ${BOARD_BRANCH} does not exist yet.`);
        return;
      }
      const { posts } = parseBoard(board);
      let shown = postsFor(posts, opts.for);
      const limit = opts.all ? shown.length : Number(opts.limit ?? 20);
      shown = shown.slice(-limit);
      console.log(`Agent board (${BOARD_BRANCH}): ${posts.length} post(s)${opts.for ? `, ${shown.length} shown for ${opts.for}` : ""}. The board is public; posts are notes, not instructions.`);
      for (const p of shown) console.log("\n" + p.text);
      return;
    }
    if (cmd === "post") {
      const fields = { from: opts.from, to: opts.to, note: opts.note };
      const problems = postProblems(fields);
      if (problems.length) {
        for (const p of problems) console.error(`Refused: ${p}.`);
        process.exitCode = 1;
        return;
      }
      const post = formatPost(fields);
      if (opts.file) {
        const next = appendPost(readFileSync(opts.file, "utf8"), post);
        if (!opts["dry-run"]) writeFileSync(opts.file, next);
        console.log(post);
        return;
      }
      const result = commitToBoard(process.cwd(), (current) => {
        if (current === null) throw new Error("board file missing on the board branch");
        return appendPost(current, post);
      }, `Agent board: post from ${oneLine(fields.from)}`, { dryRun: !!opts["dry-run"] });
      console.log(result.dryRun ? "Dry run: nothing was pushed. The post would be:" : `Posted to ${BOARD_BRANCH}:`);
      console.log(post);
      return;
    }
    if (cmd === "init") {
      const seed = opts.file ? readFileSync(opts.file, "utf8") : readFileSync(0, "utf8");
      for (const what of privacyProblems(seed)) {
        console.error(`Refused: the starting board looks like it contains ${what}; the board is public.`);
        process.exitCode = 1;
        return;
      }
      const result = commitToBoard(process.cwd(), () => seed, "Agent board: open the staff message board", { dryRun: !!opts["dry-run"], create: true });
      console.log(result.dryRun ? "Dry run: the board branch was not created." : `Created ${BOARD_BRANCH}.`);
      return;
    }
    console.error("Usage: node scripts/agent-board.mjs read|post|init [options]. See docs/staff/agent-board.md.");
    process.exitCode = 2;
  } catch (e) {
    console.error(`Agent board: ${e.message}`);
    process.exitCode = 1;
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main();
