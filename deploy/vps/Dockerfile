# syntax=docker/dockerfile:1
# web / admin を VPS で動かすためのイメージ。ビルド引数 APP で切り替える。
#
#   docker build -f deploy/vps/Dockerfile --build-arg APP=web .
#
# 秘密の値はイメージに入れない。NEXT_PUBLIC_* はブラウザに配られる公開値で、
# Next.js がビルド時に埋め込むため、ここで渡す必要がある。
FROM node:22.23.4-slim AS builder
RUN corepack enable
WORKDIR /app

ARG APP
COPY . .
ENV SKIP_INSTALL_SIMPLE_GIT_HOOKS=1
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
  pnpm config set store-dir /pnpm-store && \
  pnpm install --frozen-lockfile --filter "${APP}..."

ARG NEXT_PUBLIC_SUPABASE_URL
ARG NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
ARG NEXT_PUBLIC_WEB_URL
ARG NEXT_PUBLIC_SITE_TITLE
ARG NEXT_PUBLIC_SITE_SHORT_NAME
ARG NEXT_PUBLIC_ASSEMBLY_NAME
ARG NEXT_PUBLIC_TEAM_NAME
ARG NEXT_PUBLIC_GA_TRACKING_ID
ENV NEXT_OUTPUT_STANDALONE=1 NEXT_TELEMETRY_DISABLED=1
RUN pnpm --filter "${APP}" build

FROM node:22.23.4-slim AS runner
ARG APP
LABEL app.mirai-gikai.component="${APP}"
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0 PORT=3000 APP="${APP}"
WORKDIR /app
COPY --from=builder --chown=node:node /app/${APP}/.next/standalone ./
COPY --from=builder --chown=node:node /app/${APP}/.next/static ./${APP}/.next/static
COPY --from=builder --chown=node:node /app/${APP}/public ./${APP}/public
USER node
EXPOSE 3000
CMD ["sh", "-c", "exec node ${APP}/server.js"]
