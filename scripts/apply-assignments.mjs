// Applies one Chief of Staff batch to one desk list (see
// scripts/lib/assignment-intake.mjs). Run by scripts/assignments-handoff.sh in
// the Assignments workflow.
//   ASSIGNMENT_LIST=news|sports ASSIGNMENT_ITEMS='[...]' node scripts/apply-assignments.mjs
// Writes only the list file for that desk. Exits non-zero, writing nothing, on
// any invalid input.
import { IntakeError, LISTS, mergeIncoming, parseIncoming } from "./lib/assignment-intake.mjs";
import { readAssignments, writeAssignments } from "./lib/assignments.mjs";

const list = process.env.ASSIGNMENT_LIST ?? "";
try {
  const incoming = parseIncoming(process.env.ASSIGNMENT_ITEMS ?? "", list);
  const file = LISTS[list];
  const { items: existing, problem } = readAssignments(file);
  if (problem) throw new IntakeError(`${file} cannot be read (${problem}); fix it by hand first`);
  const r = mergeIncoming(existing, incoming, new Date());
  writeAssignments(r.items, file);
  console.log(
    `[assignments] ${list}: added ${r.added.length}, updated ${r.updated.length}, withdrawn ${r.withdrawn.length}, ignored as stale ${r.ignored.length}; list now ${r.items.length}.`,
  );
} catch (err) {
  console.error(`[assignments] rejected: ${err instanceof IntakeError ? err.message : "unexpected error"}`);
  process.exit(1);
}
