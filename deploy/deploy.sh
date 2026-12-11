#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CACHE_TARGET="/var/cache/umall-web"
STANDALONE_CACHE="$REPO_DIR/.next/standalone/.next/cache"

cd "$REPO_DIR"

echo "==> Building Next.js standalone bundle..."
pnpm run build

echo "==> Linking persistent Next.js cache ($CACHE_TARGET)..."
rm -rf "$STANDALONE_CACHE"
ln -s "$CACHE_TARGET" "$STANDALONE_CACHE"

echo "==> Restarting umall-web.service..."
sudo systemctl restart umall-web.service
sudo systemctl is-active --quiet umall-web.service

echo "==> Running local smoke checks on http://127.0.0.1:3000..."
for i in $(seq 1 15); do
  if curl -fsS -o /dev/null http://127.0.0.1:3000/; then
    break
  fi
  if [ "$i" -eq 15 ]; then
    echo "Smoke check failed: http://127.0.0.1:3000/ did not respond in time" >&2
    journalctl -u umall-web.service -n 30 --no-pager >&2 || true
    exit 1
  fi
  sleep 1
done

curl -fsS -o /dev/null -w "home:%{http_code}\n" http://127.0.0.1:3000/
curl -fsS -o /dev/null -w "app-ssr:%{http_code}\n" http://127.0.0.1:3000/app/team
curl -fsS -o /dev/null -w "stats-api:%{http_code}\n" http://127.0.0.1:3000/public-data/app-public-stats
echo "==> Deploy complete."
