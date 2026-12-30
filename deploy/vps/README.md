# VPS での運用

web と admin を Docker コンテナとして VPS で動かすための一式。Supabase はそのまま使い、
Vercel の代わりに表示部分だけをここで動かす。

## 仕組み

1. main に入ると `deploy.yml` が DBマイグレーションを行う
2. 成功すると `deploy_vps.yml` がイメージを作り、起動を確かめて GHCR に置く
3. VPS のタイマーが3分おきに新しいイメージを確認し、あれば入れ替える
4. 起動確認に失敗したら、直前のイメージに自動で戻す

GitHub に VPS の鍵は置かない。イメージに秘密の値は入らない。

## ファイル

| ファイル | 役割 |
| --- | --- |
| `Dockerfile` | web / admin 共通のイメージ定義 |
| `compose.yml` | コンテナの構成 |
| `update.sh` | 新しいイメージへの入れ替えと、失敗時の巻き戻し |
| `mirai-gikai-update.*` | `update.sh` を定期実行する systemd の設定 |
| `nginx.conf.example` | 既存の Nginx に足す設定例 |
| `*.env.example` | 秘密の値を置くファイルのひな形 |

## 初回の設定

### GitHub

Settings → Secrets and variables → Actions → Variables に登録する。
どれもブラウザに配られる公開値。

- 必須: `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` / `NEXT_PUBLIC_WEB_URL`
- 任意: `NEXT_PUBLIC_SITE_TITLE` / `NEXT_PUBLIC_SITE_SHORT_NAME` / `NEXT_PUBLIC_ASSEMBLY_NAME` /
  `NEXT_PUBLIC_TEAM_NAME` / `NEXT_PUBLIC_GA_TRACKING_ID`
- 最後に `VPS_DEPLOY_ENABLED` を `true` にすると、イメージの公開が始まる

GHCR のパッケージは最初は非公開で作られる。リポジトリと同じく公開にすれば、VPS 側のログインは要らない。

### VPS

```bash
install -d -m 700 /opt/mirai-gikai
# compose.yml と update.sh を /opt/mirai-gikai に置く
# web.env と admin.env をひな形から作り、chmod 600 にする
echo "BIND_ADDRESS=<Nginx から届くホスト側のアドレス>" > /opt/mirai-gikai/.env
/opt/mirai-gikai/update.sh
# mirai-gikai-update.service と .timer を /etc/systemd/system に置く
systemctl enable --now mirai-gikai-update.timer
```

Nginx は `nginx.conf.example` を足し、`nginx -t` が通ってから再読み込みする。

管理画面のURLを変えるときは、GitHub の Secret `ADMIN_AUTH_CALLBACK_URL` を
`https://<管理画面のホスト>/api/auth/callback` に更新する。

## 日常の操作

```bash
cd /opt/mirai-gikai
docker compose ps                                  # 状態
docker compose logs --tail 100 web                 # ログ
journalctl -u mirai-gikai-update --since today     # 入れ替えの記録
systemctl disable --now mirai-gikai-update.timer   # 自動の入れ替えを止める
```

特定の版に戻すときは、タイマーを止めてから次を実行する。

```bash
docker pull ghcr.io/yukihoz/mirai-gikai-web:<コミットSHA>
docker tag  ghcr.io/yukihoz/mirai-gikai-web:<コミットSHA> ghcr.io/yukihoz/mirai-gikai-web:production
docker compose up -d --no-deps web
```

## 本家の更新を取り込むとき

次の独自差分が残っているかを確かめる。

- `web/next.config.ts` と `admin/next.config.ts` の `output`
- `web/src/app/(main)/layout.tsx` の `process.env.VERCEL &&`
- `admin/src/app/api/auth/callback/route.ts` の `resolveRequestOrigin`
