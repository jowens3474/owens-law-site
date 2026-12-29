// Run with: node --test scripts/desk-publish-retry.test.mjs
// The news desk, laws desk and held-draft pushes, against a local bare remote.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { execFileSync } from "node:child_process";
import { pushBriefWithRetry } from "./lib/push-brief-retry.mjs";
import { reapplyOutcome, applyOutcome, writeAssignments } from "./lib/assignments.mjs";
import { commitHeld } from "./lib/verify/desk.mjs";
import { commitLaw, retireQueueItem } from "./laws-desk.mjs";

const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();

const POSTS = "lib/posts.ts";
const LAWS = "lib/laws.ts";
const LIST = "data/assignments.json";
const QUEUE = "data/laws-queue.json";

const entry = (slug, bill = "") => `  {\n    slug: "${slug}",\n${bill ? `    bill: "${bill}",\n` : ""}  },\n`;
const add = (dir, file, text) => {
  const cur = readFileSync(join(dir, file), "utf8");
  writeFileSync(join(dir, file), cur.replace(/\[\n/, (m) => m + text));
};
const put = (dir, file, text) => {
  mkdirSync(dirname(join(dir, file)), { recursive: true });
  writeFileSync(join(dir, file), text);
};
const json = (v) => JSON.stringify(v, null, 2) + "\n";

const ITEMS = [{ id: "a1", topic: "one" }, { id: "a2", topic: "two" }];
const QUEUED = [{ bill: "HB 1", hint: "first" }, { bill: "HB 2", hint: "second" }];

// Runs `fn` inside this run's shallow clone, with a second clone as "the other desk".
function withRepo(fn) {
  const root = mkdtempSync(join(tmpdir(), "desk-retry-"));
  const remote = join(root, "remote.git");
  const other = join(root, "other");
  const desk = join(root, "desk");
  const cwd = process.cwd();
  try {
    git(root, "init", "-q", "--bare", "-b", "main", remote);
    git(root, "clone", "-q", remote, other);
    git(other, "config", "user.name", "t");
    git(other, "config", "user.email", "t@example.com");
    put(other, POSTS, "const POSTS: Post[] = [\n" + entry("old-story") + "];\n");
    put(other, LAWS, "export const LAWS: Law[] = [\n" + entry("old-law", "SB 9") + "];\n");
    put(other, LIST, json(ITEMS));
    put(other, QUEUE, json(QUEUED));
    git(other, "add", ".");
    git(other, "commit", "-q", "-m", "init");
    git(other, "push", "-q", "origin", "HEAD:main");
    git(root, "clone", "-q", "--depth", "1", "file://" + remote, desk);
    git(desk, "config", "user.name", "d");
    git(desk, "config", "user.email", "d@example.com");
    process.chdir(desk);
    const show = (file) => git(remote, "show", "main:" + file);
    const commits = () => git(remote, "log", "--format=%s", "main").split("\n");
    const otherPublishes = (change, message = "Other desk") => {
      git(other, "pull", "-q", "origin", "main");
      change(other);
      git(other, "add", ".");
      git(other, "commit", "-q", "-m", message);
      git(other, "push", "-q", "origin", "HEAD:main");
    };
    fn({ desk, remote, show, commits, otherPublishes });
  } finally {
    process.chdir(cwd);
    rmSync(root, { recursive: true, force: true });
  }
}

// What autopilot.mjs does around its push.
function publishNews(slug, { push } = {}) {
  add(".", POSTS, entry(slug));
  writeAssignments(applyOutcome(ITEMS, "a1", "done").items, LIST);
  git(".", "add", POSTS, LIST);
  git(".", "commit", "-q", "-m", "Autopilot: news");
  return pushBriefWithRetry({
    label: "autopilot", slug, articleObj: entry(slug), files: [POSTS], commitMsg: "Autopilot: news", push,
    rebuild: () => reapplyOutcome("a1", "done"),
  });
}

// What laws-desk.mjs does before it commits.
function publishLaw(slug, bill) {
  const queue = structuredClone(QUEUED);
  const queuePick = { queue, idx: 0, entry: queue[0] };
  add(".", LAWS, entry(slug, bill));
  queue.splice(0, 1);
  writeFileSync(QUEUE, json(queue));
  commitLaw({ slug, bill, title: "t" }, entry(slug, bill), queuePick);
}

test("no collision: one push, one commit on top of main", () => {
  withRepo(({ show, commits }) => {
    assert.deepEqual(publishNews("news-story"), { pushed: true, attempts: 1 });
    assert.match(show(POSTS), /news-story/);
    assert.deepEqual(commits(), ["Autopilot: news", "init"]);
  });
  withRepo(({ show, commits }) => {
    publishLaw("new-law", "HB 1");
    assert.match(show(LAWS), /new-law/);
    assert.deepEqual(JSON.parse(show(QUEUE)), [QUEUED[1]]);
    assert.deepEqual(commits(), ["What Passed: HB 1: t", "init"]);
  });
});

test("news desk collision: both stories are kept and the list is re-applied to main's copy", () => {
  withRepo(({ show, commits, otherPublishes }) => {
    otherPublishes((d) => {
      add(d, POSTS, entry("sports-story"));
      put(d, LIST, json([...ITEMS, { id: "a3", topic: "added meanwhile" }]));
    });
    assert.deepEqual(publishNews("news-story"), { pushed: true, attempts: 2 });
    for (const slug of ["news-story", "sports-story", "old-story"]) assert.match(show(POSTS), new RegExp(slug));
    assert.deepEqual(JSON.parse(show(LIST)).map((a) => a.id), ["a2", "a3"]);
    assert.deepEqual(commits(), ["Autopilot: news", "Other desk", "init"]);
  });
});

test("laws desk collision: both entries are kept and the queue change survives", () => {
  withRepo(({ show, commits, otherPublishes }) => {
    otherPublishes((d) => {
      add(d, LAWS, entry("other-law", "HB 7"));
      put(d, QUEUE, json([...QUEUED, { bill: "HB 3", hint: "added meanwhile" }]));
    });
    publishLaw("new-law", "HB 1");
    for (const slug of ["new-law", "other-law", "old-law"]) assert.match(show(LAWS), new RegExp(slug));
    assert.deepEqual(JSON.parse(show(QUEUE)).map((q) => q.bill), ["HB 2", "HB 3"]);
    assert.deepEqual(commits(), ["What Passed: HB 1: t", "Other desk", "init"]);
  });
});

test("laws desk queue rotation survives a collision", () => {
  withRepo(({ show, otherPublishes }) => {
    otherPublishes((d) => put(d, QUEUE, json([...QUEUED, { bill: "HB 3", hint: "added meanwhile" }])));
    const queue = structuredClone(QUEUED);
    retireQueueItem({ queue, idx: 0, entry: queue[0] }, "too long");
    assert.deepEqual(JSON.parse(show(QUEUE)), [
      QUEUED[1],
      { bill: "HB 3", hint: "added meanwhile" },
      { ...QUEUED[0], attempts: 1, lastError: "too long" },
    ]);
  });
});

test("slug already on main: fails without publishing it twice", () => {
  withRepo(({ show, commits, otherPublishes }) => {
    otherPublishes((d) => add(d, POSTS, entry("news-story")));
    assert.throws(() => publishNews("news-story"), /news-story is already on main/);
    assert.equal(show(POSTS).match(/news-story/g).length, 1);
    assert.deepEqual(commits(), ["Other desk", "init"]);
  });
  withRepo(({ commits, otherPublishes }) => {
    otherPublishes((d) => add(d, LAWS, entry("new-law", "HB 1")));
    assert.throws(() => publishLaw("new-law", "HB 1"), /new-law is already on main/);
    assert.deepEqual(commits(), ["Other desk", "init"]);
  });
  withRepo(({ commits, otherPublishes }) => {
    otherPublishes((d) => add(d, LAWS, entry("same-bill-other-slug", "HB 1")));
    assert.throws(() => publishLaw("new-law", "HB 1"), /HB 1 is already on main/);
    assert.deepEqual(commits(), ["Other desk", "init"]);
  });
});

test("three rejections: gives up with a clear error and leaves main alone", () => {
  withRepo(({ commits }) => {
    let calls = 0;
    const push = () => { calls++; throw Object.assign(new Error("rejected"), { stderr: " ! [rejected] HEAD -> main (fetch first)" }); };
    assert.throws(() => publishNews("news-story", { push }), /rejected 3 times/);
    assert.equal(calls, 3);
    assert.deepEqual(commits(), ["init"]);
  });
});

test("held draft: the sealed record lands on top of the other desk's commit", () => {
  withRepo(({ show, commits, otherPublishes }) => {
    otherPublishes((d) => add(d, POSTS, entry("sports-story")));
    put(".", "data/verify/records/r.json", "sealed\n");
    commitHeld({ files: ["data/verify/records/r.json"], label: "news desk" });
    assert.equal(show("data/verify/records/r.json"), "sealed");
    assert.match(show(POSTS), /sports-story/);
    assert.deepEqual(commits(), ["Verification: held a news desk draft for editorial review", "Other desk", "init"]);
  });
});
