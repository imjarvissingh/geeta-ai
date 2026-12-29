#!/usr/bin/env bash
# Brings the newest version of main and of every draft into this branch. Never merge this branch into main.
# Notes in docs/ that clash keep both sides. A clash in code stops here for a person to settle.
set -euo pipefail
cd "$(dirname "$0")/.."
git fetch origin
for b in main $(grep -v '^#' test-copy/drafts.txt); do
  git merge --no-edit "origin/$b" && continue
  clash=$(git diff --name-only --diff-filter=U)
  for f in $clash; do
    [[ $f == docs/* ]] && sed -i '/^<<<<<<< /d;/^=======$/d;/^>>>>>>> /d' "$f" && git add "$f"
  done
  clash=$(git diff --name-only --diff-filter=U)
  if [ -n "$clash" ]; then echo "Settle by hand, commit, then run this again:"; echo "$clash"; exit 1; fi
  git commit --no-edit
done
