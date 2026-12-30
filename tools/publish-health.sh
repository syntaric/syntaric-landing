#!/usr/bin/env bash
# Publishes health/ as health.syntaric.com.
#
# GitHub Pages serves one domain for each repository, and this repository is
# syntaric.com. The page therefore has a repository of its own, health-landing
# in the same account, which holds nothing but the content of health/ (its
# CNAME file names the domain). This script pushes the committed state of
# health/ to that repository's main branch; nothing is ever edited there.
#
# Usage: tools/publish-health.sh [repository-url]
#   (default: the origin's address with syntaric-landing replaced by
#   health-landing)
# One-time setup of the repository and the DNS record: README.md,
# "Publishing health.syntaric.com".

set -eu

cd "$(dirname "$0")/.."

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
git push "$target" "$commit:refs/heads/main"
echo "publish-health: pushed health/ at $(git rev-parse --short HEAD) to $target"
