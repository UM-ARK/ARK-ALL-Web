#!/usr/bin/env bash
set -euo pipefail

REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DIST="$REPO_DIR/.next"
BUILD="$DIST/.deploy-build"
CACHE_TARGET="/var/cache/umall-web"
SERVICE="umall-web.service"
backup=""
published=false

cd "$REPO_DIR"
mkdir -p "$DIST/cache"
exec 9>"$DIST/deploy.lock"
flock -n 9 || { echo "Another Web deployment is running." >&2; exit 1; }

# 固定建置路徑供 Webpack 重用快取。鎖內只清理由本腳本管理的工作目錄。
cleanup() {
  local result=$?
  trap - EXIT
  trap '' HUP INT TERM
  if [[ "$published" == false && -n "$backup" && -d "$backup/standalone" ]]; then
    echo "==> Restoring previous Web release..." >&2
    for part in static standalone; do
      if [[ -e "$backup/$part" || -L "$backup/$part" ]]; then
        if [[ -e "$DIST/$part" || -L "$DIST/$part" ]]; then
          mv -T -- "$DIST/$part" "$BUILD/failed-$part"
        fi
        mv -T -- "$backup/$part" "$DIST/$part"
      fi
    done
    rmdir -- "$backup"
    sudo -n systemctl restart "$SERVICE" || echo "Previous files restored, but restart failed." >&2
  fi
  rm -rf -- "$BUILD"
  exit "$result"
}
trap cleanup EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM

rm -rf -- "$BUILD"
mkdir -m 700 "$BUILD"

# 僅輪替本腳本的備份及舊版 previous-<commit>.<隨機碼> 目錄。
previous=()
for dir in "$DIST"/previous-*; do
  if [[ ! -L "$dir" && -d "$dir/standalone" && ${dir##*/} =~ ^previous-(web|[[:xdigit:]]{7,40})\.[[:alnum:]]{8}$ ]]; then
    previous+=("$dir")
  fi
done

case "${1:-}" in
  "")
    revision=$(git rev-parse HEAD)
    echo "==> Building Web revision $revision..."
    git archive "$revision" | tar -x -C "$BUILD"
    for envfile in .env .env.local .env.production .env.production.local; do
      if [[ -f "$REPO_DIR/$envfile" && ! -e "$BUILD/$envfile" ]]; then
        ln -s "$REPO_DIR/$envfile" "$BUILD/$envfile"
      fi
    done
    mkdir -p "$BUILD/.next"
    ln -s "$DIST/cache" "$BUILD/.next/cache"
    pnpm_cmd=(pnpm)
    if ! command -v pnpm >/dev/null; then
      pnpm_cmd=(corepack pnpm)
    fi
    (
      cd "$BUILD"
      "${pnpm_cmd[@]}" install --frozen-lockfile
      "${pnpm_cmd[@]}" run build
    )
    echo "$revision" > "$BUILD/.next/standalone/.revision"
    ;;
  --rollback)
    if (( ${#previous[@]} != 1 )); then
      echo "Expected one previous Web release for rollback." >&2
      exit 1
    fi
    echo "==> Preparing rollback from ${previous[0]}..."
    mkdir -p "$BUILD/.next"
    cp -a --reflink=auto "${previous[0]}/standalone" "$BUILD/.next/standalone"
    cp -a --reflink=auto "$BUILD/.next/standalone/.next/static" "$BUILD/.next/static"
    ;;
  *)
    echo "Usage: $0 [--rollback]" >&2
    exit 2
    ;;
esac

# 只替換新產物裏的快取連結，不清除 systemd 管理的執行期快取。
runtime_cache="$BUILD/.next/standalone/.next/cache"
rm -rf -- "$runtime_cache"
ln -s "$CACHE_TARGET" "$runtime_cache"

# 新版與舊版位於同一檔案系統。切換或啟動失敗時，EXIT 會移回原版本。
if [[ ! -d "$DIST/standalone" || ! -d "$DIST/static" ]]; then
  echo "No running standalone layout. Follow the first deployment guide in deploy/README.md." >&2
  exit 1
fi
backup=$(mktemp -d "$DIST/previous-web.XXXXXXXX")
mv -T -- "$DIST/standalone" "$backup/standalone"
mv -T -- "$DIST/static" "$backup/static"
mv -T -- "$BUILD/.next/static" "$DIST/static"
mv -T -- "$BUILD/.next/standalone" "$DIST/standalone"
echo "==> Restarting $SERVICE..."
sudo -n systemctl restart "$SERVICE"
sudo -n systemctl is-active --quiet "$SERVICE"

echo "==> Running local smoke checks on http://127.0.0.1:3000..."
for i in $(seq 1 15); do
  if curl -fsS --max-time 5 -o /dev/null http://127.0.0.1:3000/; then
    break
  fi
  if [ "$i" -eq 15 ]; then
    echo "Smoke check failed: http://127.0.0.1:3000/ did not respond in time" >&2
    journalctl -u "$SERVICE" -n 30 --no-pager >&2 || true
    exit 1
  fi
  sleep 1
done

curl -fsS --max-time 15 -o /dev/null -w "home:%{http_code}\n" http://127.0.0.1:3000/
curl -fsS --max-time 15 -o /dev/null -w "app-ssr:%{http_code}\n" http://127.0.0.1:3000/app/team
curl -fsS --max-time 15 -o /dev/null -w "stats-api:%{http_code}\n" http://127.0.0.1:3000/public-data/app-public-stats

published=true
for dir in "${previous[@]}"; do
  rm -rf -- "$dir"
done

# 每 30 天最多清一次，當次建置依賴仍在使用中。清理失敗不回退已上線的版本。
stamp="$DIST/.pnpm-store-pruned"
if [[ -z "${1:-}" ]] && [[ ! -f "$stamp" || -n "$(find "$stamp" -mtime +29 -print)" ]]; then
  if (cd "$BUILD" && "${pnpm_cmd[@]}" store prune); then
    touch "$stamp"
  else
    echo "Warning: pnpm store prune failed. Will retry on next deployment." >&2
  fi
fi

echo "==> Deploy complete. Previous release: $backup"
