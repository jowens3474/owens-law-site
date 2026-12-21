import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { execFileSync } from "node:child_process";

const POSTS_FILE = "lib/posts.ts";
// Push the committed brief to main. If another desk pushed to main first, the
// push is rejected ("fetch first"). Then start again from the new main, put
// this brief (and its verification files) on top of it, and push again, up to
// 3 attempts in all. If the brief is already on main, stop without pushing.
// Any other failure (network, auth, permissions) stops the run as before.
const POSTS_MARKER = /const POSTS: Post\[\] = \[\n/;

function gitOut(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function isNonFastForward(err) {
  const text = String(err?.stderr ?? "") + "\n" + String(err?.stdout ?? "") + "\n" + String(err?.message ?? "");
  return /\[rejected\]|fetch first|non-fast-forward/i.test(text);
}

export function pushBriefWithRetry({ slug, articleObj, files, commitMsg, attempts = 3, push = null }) {
  const doPush = push ?? (() => execFileSync("git", ["push", "origin", "HEAD:main"], { stdio: "pipe", encoding: "utf8" }));
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      doPush();
      return { pushed: true, attempts: attempt };
    } catch (err) {
      if (!isNonFastForward(err)) {
        if (err?.stderr) process.stderr.write(String(err.stderr));
        throw err;
      }
      if (attempt === attempts) {
        throw new Error("git push origin HEAD:main was rejected " + attempts + " times because main kept moving.");
      }
      console.log("[brief] Push rejected because main moved (another desk published first); rebuilding on the new main (" + attempt + " of " + attempts + ").");
      execFileSync("git", ["fetch", "origin", "main"], { stdio: "inherit" });
      // Keep this run's own files before moving to the new main.
      const saved = new Map();
      for (const f of files) {
        if (f === POSTS_FILE) continue;
        try {
          saved.set(f, execFileSync("git", ["show", "HEAD:" + f], { encoding: "buffer" }));
        } catch {
          // The file was not part of this commit; nothing to carry over.
        }
      }
      execFileSync("git", ["reset", "--hard", "origin/main"], { stdio: "inherit" });
      const current = readFileSync(POSTS_FILE, "utf8");
      if (current.includes('slug: "' + slug + '"')) {
        console.log("[brief] " + slug + " is already on main; nothing to push.");
        return { pushed: false, attempts: attempt, alreadyOnMain: true };
      }
      const updated = current.replace(POSTS_MARKER, (m) => m + articleObj);
      if (updated === current) throw new Error("Could not find POSTS array marker on the new main.");
      writeFileSync(POSTS_FILE, updated);
      for (const [f, buf] of saved) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, buf); }
      execFileSync("git", ["add", ...files], { stdio: "inherit" });
      if (gitOut(["diff", "--cached", "--name-only"]) === "") {
        console.log("[brief] Nothing to commit after rebuilding; stopping.");
        return { pushed: false, attempts: attempt };
      }
      execFileSync("git", ["commit", "-F", "-"], { input: commitMsg, stdio: ["pipe", "inherit", "inherit"] });
    }
  }
  throw new Error("unreachable");
}
