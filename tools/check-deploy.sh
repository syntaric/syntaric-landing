#!/usr/bin/env bash
# Post-deploy check for GitHub Pages (decision #14).
# _config.yml is a deny-list; this script is its guard.
# Usage: tools/check-deploy.sh [base-url]   (default https://syntaric.com)
# Exits non-zero and prints each URL whose status code is not the expected one.

set -u

BASE="${1:-https://syntaric.com}"
BASE="${BASE%/}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

fail=0

status() {
  curl -s -o /dev/null -w '%{http_code}' --max-time 20 "$1"
}

expect() {
  local code="$1" url="$2" got
  got="$(status "$url")"
  if [ "$got" != "$code" ]; then
    echo "FAIL $url: expected $code, got $got"
    fail=1
  fi
}

# Must return 200: every URL in the sitemap baseline (includes / and /blog/).
while IFS= read -r url; do
  [ -z "$url" ] && continue
  expect 200 "${BASE}${url#https://syntaric.com}"
done < "$ROOT/tools/sitemap-baseline.txt"

# Must return 404: Jekyll's duplicate render of every post source.
for md in "$ROOT"/blog/posts/*.md; do
  name="$(basename "$md" .md)"
  expect 404 "$BASE/blog/posts/$name.html"
done

# Must return 404: private files and build inputs, and health/, which is
# served as health.syntaric.com from its own repository.
for path in \
  /health/ \
  /health/index.html \
  /blog/articles-to-copy.csv \
  /etc/syntaric_12.2025.pdf \
  /package.json \
  /package-lock.json \
  /README.md \
  /partials/nav.html \
  /tools/strands.js \
  /data/snapshot.json \
  /docs/strand-rules.md \
  /docs/strand-rules.html
do
  expect 404 "$BASE$path"
done

# Must return 200: the page published by tools/publish-health.sh.
if [ "$BASE" = "https://syntaric.com" ]; then
  expect 200 "https://health.syntaric.com/"
fi

if [ "$fail" -ne 0 ]; then
  exit 1
fi
echo "check-deploy: all URLs returned the expected status"
