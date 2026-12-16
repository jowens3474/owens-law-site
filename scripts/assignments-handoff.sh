#!/usr/bin/env bash
# The Assignments workflow's only step. Applies the Chief of Staff's batch to one
# desk list and pushes a commit that changes that one file and nothing else.
# Retries from a fresh copy of main if a desk pushed in the meantime.
#   ASSIGNMENT_TITLE='Assignments: news|sports' ASSIGNMENT_ITEMS='[...]' bash scripts/assignments-handoff.sh
#   (or ASSIGNMENT_LIST=news|sports in place of the title)
set -euo pipefail
case "${ASSIGNMENT_TITLE:-}" in
  "Assignments: news") ASSIGNMENT_LIST=news ;;
  "Assignments: sports") ASSIGNMENT_LIST=sports ;;
  "") ;;
  *) echo "::error::unknown title"; exit 1 ;;
esac
export ASSIGNMENT_LIST
case "${ASSIGNMENT_LIST:-}" in
  news) FILE=data/assignments.json ;;
  sports) FILE=data/sports-assignments.json ;;
  *) echo "::error::unknown list"; exit 1 ;;
esac
git config user.name "Jackson Wire Assignments"
git config user.email "assignments@thejacksonwire.com"
for attempt in 1 2 3; do
  git fetch -q origin main
  git reset -q --hard origin/main
  node scripts/apply-assignments.mjs
  CHANGED=$(git status --porcelain=v1 --untracked-files=all)
  if [ -z "$CHANGED" ]; then echo "No change to $FILE."; exit 0; fi
  if [ "$CHANGED" != " M $FILE" ] && [ "$CHANGED" != "?? $FILE" ]; then
    echo "::error::Refusing to commit: something other than $FILE changed."; exit 1
  fi
  git add -- "$FILE"
  if [ "$(git diff --cached --name-only)" != "$FILE" ]; then echo "::error::Staged files are not exactly $FILE."; exit 1; fi
  git commit -q -m "Assignments: Chief of Staff updated the $ASSIGNMENT_LIST desk list"
  if git push -q origin HEAD:main; then echo "Pushed $FILE."; exit 0; fi
  echo "Push refused (main moved); retrying from the new main ($attempt of 3)."
done
echo "::error::Could not push after 3 attempts."
exit 1
