#!/usr/bin/env bash
# 手元の本番設定ファイルから web.env / admin.env を作り、VPS に置く。
# 値は画面に出さず、名前だけを表示する。
#
# 使い方:
#   deploy/vps/push-env.sh <本番設定ファイル> <管理画面の公開URL> <ssh の引数...>
#
# すでにファイルがあるときは止まる。上書きするなら FORCE=1 を付ける。
set -euo pipefail
[ $# -ge 3 ] || { sed -n '5,8p' "$0" >&2; exit 2; }
src=$1 admin_url=$2
shift 2

value_of() {
  sed -n "s/^$1=//p" "$src" | tail -1 | sed -E 's/^"(.*)"$/\1/; s/(\\n)+$//'
}

# compose は env ファイルの $ を展開するため、一重引用符で囲んでそのまま渡す
line() {
  case "$2" in *\'*) echo "$1 の値に ' が含まれるため中止しました" >&2; exit 1 ;; esac
  printf "%s='%s'\n" "$1" "$2"
}

common=""
for name in SUPABASE_URL SUPABASE_SECRET_KEY REVALIDATE_SECRET AI_GATEWAY_API_KEY OPENAI_API_KEY; do
  value=$(value_of "$name")
  if [ -z "$value" ] && [ "$name" = SUPABASE_SECRET_KEY ]; then
    value=$(value_of SUPABASE_SERVICE_ROLE_KEY) # 旧名
  fi
  [ -n "$value" ] || { echo "$name が $src にないため中止しました" >&2; exit 1; }
  common+=$(line "$name" "$value")$'\n'
done
web_only=$(line ADMIN_URL "$admin_url")

put() {
  ssh "$@" "set -eu; umask 077; install -d -m 700 /opt/mirai-gikai; cd /opt/mirai-gikai
    if [ -e $file ] && [ '${FORCE:-0}' != 1 ]; then echo '$file はすでにあります（上書きするなら FORCE=1）' >&2; exit 1; fi
    cat > $file.new && mv $file.new $file && echo \"$file: \$(cut -d= -f1 $file | tr '\n' ' ')\""
}
file=web.env put "$@" <<<"$common$web_only"
file=admin.env put "$@" <<<"${common%$'\n'}"
