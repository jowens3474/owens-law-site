import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { execFileSync, spawnSync } from "node:child_process";

const POSTS_FILE = "lib/posts.ts";
// Push the committed story to main. If another desk pushed to main first, the
// push is rejected ("fetch first"). Then start again from the new main, put
// this story (and its verification files) on top of it, and push again, up to
// 3 attempts in all. If the story is already on main, stop without pushing.
// Any other failure (network, auth, permissions) stops the run as before.
//
// The Morning Brief uses the defaults. Other desks also pass:
//   storyFile, marker  where the story goes (no slug means there is no story).
//   rebuild()          re-applies the run's companion change to the new main's
//                      copy and returns the paths it wrote. Those paths must
//                      not be in `files`, which are carried over verbatim.
//                      With rebuild, a slug already on main is an error.
//   label              the log prefix.
const POSTS_MARKER = /const POSTS: Post\[\] = \[\n/;

function gitOut(args) {
  return execFileSync("git", args, { encoding: "utf8" }).trim();
}

function isNonFastForward(err) {
  const text = String(err?.stderr ?? "") + "\n" + String(err?.stdout ?? "") + "\n" + String(err?.message ?? "");
  return /\[rejected\]|fetch first|non-fast-forward/i.test(text);
}

// Captures stderr to recognise a rejection, and still shows it in the run log.
function gitPush() {
  const r = spawnSync("git", ["push", "origin", "HEAD:main"], { encoding: "utf8" });
  if (r.status === 0) return process.stderr.write(r.stderr);
  throw Object.assign(new Error("git push origin HEAD:main failed"), { stderr: r.stderr });
}

export function pushBriefWithRetry({ slug, articleObj, files, commitMsg, attempts = 3, push = null,
  storyFile = POSTS_FILE, marker = POSTS_MARKER, rebuild = null, label = "brief" }) {
  const doPush = push ?? gitPush;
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
      console.log("[" + label + "] Push rejected because main moved (another desk published first); rebuilding on the new main (" + attempt + " of " + attempts + ").");
      execFileSync("git", ["fetch", "origin", "main"], { stdio: "inherit" });
      // Keep this run's own files before moving to the new main.
      const saved = new Map();
      for (const f of files) {
        if (f === storyFile) continue;
        try {
          saved.set(f, execFileSync("git", ["show", "HEAD:" + f], { encoding: "buffer" }));
        } catch {
          // The file was not part of this commit; nothing to carry over.
        }
      }
      execFileSync("git", ["reset", "--hard", "origin/main"], { stdio: "inherit" });
      if (slug) {
        const current = readFileSync(storyFile, "utf8");
        if (current.includes('slug: "' + slug + '"')) {
          if (rebuild) throw new Error(slug + " is already on main; stopping without publishing it twice.");
          console.log("[" + label + "] " + slug + " is already on main; nothing to push.");
          return { pushed: false, attempts: attempt, alreadyOnMain: true };
        }
        const updated = current.replace(marker, (m) => m + articleObj);
        if (updated === current) throw new Error("Could not find the array marker in " + storyFile + " on the new main.");
        writeFileSync(storyFile, updated);
      }
      for (const [f, buf] of saved) { mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, buf); }
      execFileSync("git", ["add", ...files, ...(rebuild?.() ?? [])], { stdio: "inherit" });
      if (gitOut(["diff", "--cached", "--name-only"]) === "") {
        console.log("[" + label + "] Nothing to commit after rebuilding; stopping.");
        return { pushed: false, attempts: attempt };
      }
      execFileSync("git", ["commit", "-F", "-"], { input: commitMsg, stdio: ["pipe", "inherit", "inherit"] });
    }
  }
  throw new Error("unreachable");
}
