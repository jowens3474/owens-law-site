#!/usr/bin/env bash
# Closes the Assignments issue with a one-line result. Fixed text only: nothing
# from the issue is repeated back.
set -euo pipefail
case "${ISSUE:-}" in ''|*[!0-9]*) echo "::error::bad issue number"; exit 1 ;; esac
if [ "${OUTCOME:-}" = "success" ]; then
  MSG="Applied. See the latest Assignments commit on main."
else
  MSG="Rejected; nothing was changed. The workflow run log gives the reason."
fi
gh issue close "$ISSUE" --repo "$GITHUB_REPOSITORY" --comment "$MSG"
