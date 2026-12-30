#!/usr/bin/env bash
# 新しいイメージがあれば入れ替える。systemd タイマーから数分おきに呼ばれる。
# 起動確認に失敗したら直前のイメージに戻し、同じイメージは二度と試さない。
set -euo pipefail
cd "$(dirname "$0")"
exec 9>.update.lock
flock -n 9 || exit 0

services=(web admin)
image_ref() { echo "ghcr.io/yukihoz/mirai-gikai-$1:production"; }
image_id() { docker image inspect --format '{{.Id}}' "$1" 2>/dev/null || true; }
running_id() {
  local cid
  cid=$(docker compose ps -q "$1")
  [ -n "$cid" ] && docker inspect --format '{{.Image}}' "$cid" || true
}

docker compose pull --quiet
status=0
for svc in "${services[@]}"; do
  ref=$(image_ref "$svc")
  new=$(image_id "$ref")
  old=$(running_id "$svc")
  [ "$new" = "$old" ] && continue
  if [ -n "$old" ] && [ "$new" = "$(cat ".failed-$svc" 2>/dev/null || true)" ]; then
    docker tag "$old" "$ref"
    continue
  fi

  echo "updating $svc: ${old:-none} -> $new"
  if docker compose up -d --no-deps --wait --wait-timeout 90 "$svc"; then
    rm -f ".failed-$svc"
    continue
  fi

  status=1
  echo "$svc failed to become healthy" >&2
  docker compose logs --tail 50 "$svc" >&2 || true
  if [ -n "$old" ]; then
    echo "$new" >".failed-$svc"
    docker tag "$old" "$ref"
    docker compose up -d --no-deps --wait --wait-timeout 90 "$svc"
    echo "$svc rolled back to $old" >&2
  fi
done

# 1週間より古い、使っていない自分たちのイメージだけを消す（他サービスには触れない）
docker image prune -af --filter label=app.mirai-gikai.component --filter until=168h >/dev/null
exit "$status"
