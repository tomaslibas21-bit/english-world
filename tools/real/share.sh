#!/bin/bash
# share.sh "title of the commit" FILE...: commits the files named, takes in what the others have shared and pushes to the
# common branch (realistic-sample). Run it from your own copy of the repository. Nothing else ever gets pushed.
set -e; title="$1"; shift; [ $# -gt 0 ] || { echo "name the files"; exit 1; }
exec 9>/tmp/share.lock; flock 9; cd "$(git rev-parse --show-toplevel)"
for f in "$@"; do [ -f "$f" ] && grep -IqE "^(<<<<<<<|>>>>>>>) " "$f" && { echo "NOT SHARED: $f still has both sides of a conflict in it"; exit 1; }; done
git add -A -- "$@"; git diff --cached --quiet && echo "nothing new in those files" || git commit -q -m "$title"
# (nothing goes out that would stop the game for everybody: a data file that can't be read, marks of a merge left in a file)
broken() { local f; for f in $(git diff --name-only --diff-filter=AM origin/realistic-sample HEAD); do case "$f" in *.json) python3 -c 'import json,sys; json.load(open(sys.argv[1]))' "$f" 2>/dev/null || { echo "BROKEN: $f can't be read as JSON"; return 0; };; esac
  case "$f" in *.ts|*.json|*.md|*.mjs|*.py|*.html|*.css|*.sh) grep -qE '^(<<<<<<<|>>>>>>>) ' "$f" && { echo "MERGE MARKS left in $f"; return 0; };; esac; done; return 1; }
for i in 1 2 3 4; do
  git fetch -q origin realistic-sample
  git rebase -q --autostash origin/realistic-sample || { git rebase --abort; echo "CONFLICT: somebody else changed the same lines. Rebase by hand (git rebase origin/realistic-sample), keep both changes, then run this again."; exit 1; }
  broken && { echo "Not shared. Put it right, then run this again."; exit 1; }
  git push -q origin HEAD:realistic-sample && { git log --oneline -1; echo "--- news (tools/real/briefs/NEWS.md):"; grep -m 12 -A 40 "^- " tools/real/briefs/NEWS.md 2>/dev/null | head -14; exit 0; }; sleep $((i * 3)); done; echo "could not push"; exit 1
