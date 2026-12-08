#!/bin/sh
# Deploy the TOHUI STUDIO site to https://tohui8.github.io/
# Repo: tohui8/tohui8.github.io (user site — served at the domain root)
set -e
cd "$(dirname "$0")"

REPO="tohui8/tohui8.github.io"
URL="https://tohui8.github.io/"

echo "1) repo"
if gh api "repos/$REPO" >/dev/null 2>&1; then
  gh api "repos/$REPO" --jq '.full_name + " | private=" + (.private|tostring) + " | default_branch=" + .default_branch'
else
  gh repo create "$REPO" --public --description "TOHUI STUDIO — 1인 AI 자동화 스튜디오 (3D 인터랙티브 사이트)"
fi

echo "2) remote + push"
git init -q 2>/dev/null || true
git remote remove origin 2>/dev/null || true
git remote add origin "https://github.com/$REPO.git"
git fetch --depth=1 origin 2>/dev/null && \
  git -c user.name="tohui8" -c user.email="tohui8@users.noreply.github.com" -c commit.gpgsign=false \
      merge --allow-unrelated-histories --no-edit FETCH_HEAD || true
git branch -M main
git add -A
git -c user.name="tohui8" -c user.email="tohui8@users.noreply.github.com" -c commit.gpgsign=false \
    commit -q -m "TOHUI STUDIO — 3D interactive studio site" || echo "  (nothing new to commit)"
git push -u origin main

echo "3) Pages"
gh api -X POST "repos/$REPO/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 || \
  gh api -X PUT "repos/$REPO/pages" -f "source[branch]=main" -f "source[path]=/" >/dev/null 2>&1 || true
gh api "repos/$REPO/pages" --jq '{status, html_url}' 2>&1 || true

echo "4) wait for live"
i=0
while [ $i -lt 30 ]; do
  i=$((i + 1))
  code=$(curl -s -o /dev/null -w '%{http_code}' "$URL")
  echo "  try $i: $code"
  [ "$code" = "200" ] && break
  sleep 10
done
