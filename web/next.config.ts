import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  // Docker で動かすときだけ、必要なファイルをまとめた standalone を出力する
  // （deploy/vps/Dockerfile が指定する）。Vercel やローカルの出力は変えない。
  output: process.env.NEXT_OUTPUT_STANDALONE === "1" ? "standalone" : undefined,
  experimental: {
    serverSourceMaps: true,
  },
  typedRoutes: true,
  outputFileTracingIncludes: {
    "/api/og/report": ["../packages/shared/src/og/ogp-logo.png"],
  },
  redirects: async () => [
    {
      // データ利用規約を /developers 配下へ移動した際の旧URL互換
      source: "/interview-data-terms",
      destination: "/developers/interview-data-terms",
      permanent: true,
    },
  ],
  turbopack: {
    root: "../",
  },
  images: {
    // Vercel の画像最適化は Hobby プランの上限を超えると 402
    // (OPTIMIZED_IMAGE_REQUEST_PAYMENT_REQUIRED) を返し、画像が表示されなくなる。
    // 資料画像は報告資料が増えるたびに増えるため、最適化を使わず元画像をそのまま配信する。
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "127.0.0.1",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/bill-thumbnails/**",
      },
      // 委員会資料の1ページ目を画像にしたもの
      {
        protocol: "https",
        hostname: "127.0.0.1",
        pathname: "/storage/v1/object/public/shiryo-images/**",
      },
      {
        protocol: "http",
        hostname: "127.0.0.1",
        pathname: "/storage/v1/object/public/shiryo-images/**",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/public/shiryo-images/**",
      },
      ...(isDev
        ? [
            {
              protocol: "https" as const,
              hostname: "placehold.co",
            },
          ]
        : []),
    ],
    ...(isDev && {
      dangerouslyAllowSVG: true,
      contentDispositionType: "attachment" as const,
      contentSecurityPolicy:
        "default-src 'self'; script-src 'none'; sandbox;",
    }),
  },
};

export default nextConfig;
