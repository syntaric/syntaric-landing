#!/usr/bin/env bash
# Publishes health/ as health.syntaric.com.
#
# GitHub Pages serves one domain for each repository, and this repository is
# syntaric.com. The page therefore has a repository of its own, health-landing
# in the same account, which holds nothing but the content of health/ (its
# CNAME file names the domain). This script pushes the committed state of
# health/ to that repository's main branch; nothing is ever edited there.
#
# Usage: tools/publish-health.sh [--replace] [repository-url]
#   (default: the origin's address with syntaric-landing replaced by
#   health-landing)
#   --replace  overwrite a main branch that did not come from health/, such
#              as the "Initial commit" GitHub makes when a repository is
#              created with a README. Needed once at most; the script names
#              the commits it would overwrite before you use it.
# One-time setup of the repository and the DNS record: README.md,
# "Publishing health.syntaric.com".

set -eu

cd "$(dirname "$0")/.."

replace=0
if [ "${1:-}" = "--replace" ]; then
  replace=1
  shift
fi

origin="$(git remote get-url origin)"
target="${1:-${origin/syntaric-landing/health-landing}}"
if [ "$target" = "$origin" ]; then
  echo "publish-health: cannot tell the health-landing repository from origin ($origin); pass its address"
  exit 1
fi

if [ -n "$(git status --porcelain -- health)" ]; then
  echo "publish-health: health/ has changes that are not committed. Run npm run build, commit, then publish."
  exit 1
fi

node blog/build.js --check

commit="$(git subtree split --prefix health HEAD)"

# What is on the repository's main branch now. A commit from an earlier
# publish is an ancestor of $commit and the push simply adds to it. Anything
# else did not come from health/ and can only be overwritten.
there="$(git ls-remote "$target" refs/heads/main | cut -f1)"
if [ -n "$there" ] && ! git merge-base --is-ancestor "$there" "$commit" 2>/dev/null; then
  git fetch -q "$target" main
  if [ "$replace" -eq 0 ]; then
    echo "publish-health: $target already has commits on main that did not come from health/:"
    git log --format='  %h %ad %s' --date=short -5 FETCH_HEAD
    echo "  files: $(git ls-tree -r --name-only FETCH_HEAD | tr '\n' ' ')"
    echo "If these can go (a new repository's \"Initial commit\" can), run:"
    echo "  npm run publish:health -- --replace"
    exit 1
  fi
  # Only if main is still the commit shown above.
  git push --force-with-lease="refs/heads/main:$there" "$target" "$commit:refs/heads/main"
else
  git push "$target" "$commit:refs/heads/main"
fi
echo "publish-health: pushed health/ at $(git rev-parse --short HEAD) to $target"
