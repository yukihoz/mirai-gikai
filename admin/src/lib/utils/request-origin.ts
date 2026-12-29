/**
 * ブラウザから見えているオリジンを返す。
 *
 * Next.js を自前のサーバーで動かすと、request.url のホストは待ち受けアドレス
 * （http://0.0.0.0:3000 など）になる。そのままリダイレクト先に使うとブラウザが
 * 開けないため、リバースプロキシが付けるヘッダーを優先する。
 *
 * 前提: x-forwarded-host / x-forwarded-proto はプロキシ側で必ず上書きすること。
 */
export function resolveRequestOrigin(
  requestUrl: string,
  headers: Headers
): string {
  const host = headers.get("x-forwarded-host")?.split(",")[0]?.trim();
  if (!host) return new URL(requestUrl).origin;

  const proto = headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
  return `${proto || "https"}://${host}`;
}
