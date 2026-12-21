import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { pushBriefWithRetry } from "./lib/push-brief-retry.mjs";

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const posts = (slugs) =>
  "const POSTS: Post[] = [\n" +
  slugs.map((s) => '  {\n    slug: "' + s + '",\n    title: "t",\n  },\n').join("") +
  "];\n";

const article = (slug) => '  {\n    slug: "' + slug + '",\n    title: "Morning Brief",\n  },\n';

function setup() {
  const root = mkdtempSync(join(tmpdir(), "mb-retry-"));
  const remote = join(root, "remote.git");
  const other = join(root, "other");
  const brief = join(root, "brief");
  git(root, "init", "-q", "--bare", "-b", "main", remote);
  git(root, "clone", "-q", remote, other);
  for (const d of [other]) {
    git(d, "config", "user.name", "t");
    git(d, "config", "user.email", "t@example.com");
  }
  mkdirSync(join(other, "lib"));
  writeFileSync(join(other, "lib/posts.ts"), posts(["old-story"]));
  git(other, "add", ".");
  git(other, "commit", "-q", "-m", "init");
  git(other, "push", "-q", "origin", "HEAD:main");
  git(root, "clone", "-q", "--depth", "1", "file://" + remote, brief);
  git(brief, "config", "user.name", "b");
  git(brief, "config", "user.email", "b@example.com");
  return { root, remote, other, brief };
}

function commitBrief(brief, slug, record) {
  const cur = readFileSync(join(brief, "lib/posts.ts"), "utf8");
  writeFileSync(join(brief, "lib/posts.ts"), cur.replace(/const POSTS: Post\[\] = \[\n/, (m) => m + article(slug)));
  const files = ["lib/posts.ts"];
  if (record) {
    mkdirSync(join(brief, "data/verify/records"), { recursive: true });
    writeFileSync(join(brief, "data/verify/records/r.json"), record);
    files.push("data/verify/records/r.json");
  }
  git(brief, "add", ...files);
  git(brief, "commit", "-q", "-m", "Morning Brief: test");
  return files;
}

function otherDeskPublishes(other, slug) {
  git(other, "pull", "-q", "origin", "main");
  const cur = readFileSync(join(other, "lib/posts.ts"), "utf8");
  writeFileSync(join(other, "lib/posts.ts"), cur.replace(/const POSTS: Post\[\] = \[\n/, (m) => m + article(slug)));
  git(other, "commit", "-q", "-am", "Sports desk: " + slug);
  git(other, "push", "-q", "origin", "HEAD:main");
}

function mainPosts(remote) {
  return git(remote, "show", "main:lib/posts.ts");
}

test("normal push succeeds on the first attempt", () => {
  const { root, remote, brief } = setup();
  try {
    const files = commitBrief(brief, "morning-brief-2026-12-21", null);
    const cwd = process.cwd();
    process.chdir(brief);
    try {
      const r = pushBriefWithRetry({ slug: "morning-brief-2026-12-21", articleObj: article("morning-brief-2026-12-21"), files, commitMsg: "Morning Brief: test" });
      assert.equal(r.pushed, true);
      assert.equal(r.attempts, 1);
    } finally { process.chdir(cwd); }
    assert.match(mainPosts(remote), /morning-brief-2026-12-21/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("rejected push because another desk published first is retried on the new main", () => {
  const { root, remote, other, brief } = setup();
  try {
    const files = commitBrief(brief, "morning-brief-2026-12-21", '{"sealed":true}\n');
    otherDeskPublishes(other, "sports-story");
    const cwd = process.cwd();
    process.chdir(brief);
    try {
      const r = pushBriefWithRetry({ slug: "morning-brief-2026-12-21", articleObj: article("morning-brief-2026-12-21"), files, commitMsg: "Morning Brief: test" });
      assert.equal(r.pushed, true);
      assert.equal(r.attempts, 2);
    } finally { process.chdir(cwd); }
    const p = mainPosts(remote);
    assert.match(p, /morning-brief-2026-12-21/);
    assert.match(p, /sports-story/);
    assert.match(p, /old-story/);
    assert.equal(git(remote, "show", "main:data/verify/records/r.json"), '{"sealed":true}');
    assert.equal(git(remote, "log", "--format=%s", "-1", "main"), "Morning Brief: test");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("a push failure that is not main moving is not retried", () => {
  const { root, brief } = setup();
  try {
    let calls = 0;
    const cwd = process.cwd();
    process.chdir(brief);
    try {
      assert.throws(() => pushBriefWithRetry({
        slug: "x", articleObj: article("x"), files: ["lib/posts.ts"], commitMsg: "m",
        push: () => { calls++; const e = new Error("remote: Permission denied"); e.stderr = "remote: Permission denied"; throw e; },
      }), /Permission denied/);
    } finally { process.chdir(cwd); }
    assert.equal(calls, 1);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("gives up after 3 rejected attempts", () => {
  const { root, brief } = setup();
  try {
    let calls = 0;
    const cwd = process.cwd();
    process.chdir(brief);
    try {
      assert.throws(() => pushBriefWithRetry({
        slug: "morning-brief-x", articleObj: article("morning-brief-x"), files: ["lib/posts.ts"], commitMsg: "m",
        push: () => { calls++; const e = new Error("rejected"); e.stderr = " ! [rejected]        HEAD -> main (fetch first)"; throw e; },
      }));
    } finally { process.chdir(cwd); }
    assert.equal(calls, 3);
  } finally { rmSync(root, { recursive: true, force: true }); }
});
