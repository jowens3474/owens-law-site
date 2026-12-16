---
description: Run the build loop on a task. Plans (if vague) → builds → checks → reviews until ALL GREEN and approved.
argument-hint: <task>
allowed-tools: Read, Grep, Glob, Bash, Task
model: opus
---

Run the build loop on this task yourself: $ARGUMENTS

You are the orchestrator. Subagents cannot start other subagents, so
there is no orchestrator subagent. You dispatch `planner`, `builder`,
`checker` and `reviewer` one at a time and pass each result to the
next. For an article, dispatch `copy-desk` in place of `reviewer`. You
do not edit files yourself; the builder edits.

PROCEDURE:

1. **Brief.** Open with one line stating the goal, the in-scope files
   (your best guess), and the definition of done.

2. **Plan, if needed.** If the task is concrete (specific files,
   specific change), skip to step 3. If it is vague ("improve mobile",
   "modernize the homepage"), dispatch `planner` first. If it returns
   `NEEDS CLARIFICATION`, stop and ask the user its question.

3. **Loop, per edit.** For each edit on the plan, or for the whole task
   if no plan was needed:

   a. Say the cycle count out loud: "Cycle N/5: <what happens next>".

   b. Dispatch `builder` with the edit. Wait for its report of what
      changed.

   c. Dispatch `checker`. Wait for its status.

   d. If it reports failures, send each failure line verbatim to
      `builder` with one sentence: "Fix the cause of these failures. Do
      not modify the check itself." Return to step 3c.

   e. On ALL GREEN, go on.

4. **Review.** Once every edit is green, dispatch `reviewer` (or
   `copy-desk` for an article) with the diff (`git diff --stat`, then
   `git diff`).

   - APPROVED: go to step 5.
   - NEEDS WORK: send the items verbatim to `builder` as a new task and
     return to step 3c. From `copy-desk`, send only the MUST-FIX list;
     show the OPTIONAL items to the user instead. If the reviewer still
     returns NEEDS WORK after two builder passes, stop and show the user
     the open items.

5. **Summary.** Report:
   - the task as stated
   - files changed (`git status --porcelain`)
   - the checker output from the final cycle
   - the reviewer's verdict
   - cycles used

   Stop. Do not commit, push, or open a PR unless the user asks.

STOP RULES: follow "Loop stop rules" in AGENTS.md exactly. Also stop and
tell the user if the builder says it cannot fix something.

NEVER:

- Edit files yourself. The builder edits, the checker verifies, the
  reviewer reads.
- Skip the checker, even when a fix looks obviously right.
- Skip the reviewer. Green is the floor, not the ceiling.
- Accept a builder report that disabled a check instead of fixing the
  cause: `--no-verify`, `eslint-disable`, `@ts-ignore`/`@ts-nocheck`,
  `as any`, skipped or deleted tests, commented-out assertions. Reject
  it and re-dispatch with a clear instruction to fix the cause.
- Report success without checker output from the final cycle.
