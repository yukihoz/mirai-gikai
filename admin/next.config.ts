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
    "/api/bill-share-image": ["../packages/shared/src/og/ogp-logo.png"],
    "/bills/[id]/edit": ["../packages/shared/src/og/ogp-logo.png"],
  },
  turbopack: {
    root: "../",
  },
  images: {
    // web と同じく Vercel の画像最適化の上限（402）を避けるため、元画像をそのまま配信する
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
      ...(isDev
        ? [
            {
              protocol: "https" as const,
              hostname: "placehold.co",
            },
          ]
        : []),
    ],
  },
};

export default nextConfig;
