<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

## The loop

The main session is the orchestrator. Subagents cannot start other
subagents, so the main session dispatches `planner`, `builder`,
`checker` and `reviewer` itself; `/build-loop` spells out the steps.
For an article, `copy-desk` takes the reviewer's place: it checks every
fact and quote against the saved sources and the house rules.

## Loop stop rules

The team — the orchestrating main session, planner, builder, checker,
and reviewer or copy-desk — loops until one of these is true:

- ALL GREEN and reviewer APPROVED: every check passes and the
  reviewer signs off. Stop and report success with proof.
- 5 cycles used: stop. Report what still fails and what was tried.
- Same failure twice in a row: stop. The builder is guessing, not
  fixing. Escalate to me.
- A fix makes a previously passing check fail: stop. Something is
  being broken to fix something else.
- Reviewer returns NEEDS WORK twice in a row after fixes: stop.
  Polish has hit diminishing returns; surface the open items.
- Planner returns NEEDS CLARIFICATION: stop and ask the question
  before any code is written.

Never report success without checker output from the final cycle.
Never weaken or delete a check to reach ALL GREEN.

