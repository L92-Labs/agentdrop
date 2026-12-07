# Agentdrop on Docker (Node runtime: SQLite for metadata, local disk for files).
# Build from the repository root, because apps/api is a pnpm workspace package:
#   docker build -f apps/api/Dockerfile -t agentdrop .

FROM node:22-slim AS build
RUN npm install -g pnpm@11.16.0
WORKDIR /repo

# Install from the lockfile first, so source edits do not invalidate this layer.
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY apps/api/package.json apps/api/
COPY packages/cli/package.json packages/cli/
RUN pnpm install --frozen-lockfile --filter agentdrop...

COPY apps/api apps/api
RUN pnpm --filter agentdrop build:node

FROM node:22-slim AS runtime
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=8787 \
    DATA_DIR=/data
WORKDIR /app

# The bundle is self-contained (dependencies included). Only node:sqlite, a built-in, is external.
COPY --from=build /repo/apps/api/dist/ ./
RUN mkdir -p /data && chown node:node /data

USER node
VOLUME ["/data"]
EXPOSE 8787

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://127.0.0.1:' + process.env.PORT + '/healthz').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"

# node:sqlite is still flagged experimental in Node 22; that is the only warning silenced.
CMD ["node", "--disable-warning=ExperimentalWarning", "server.mjs"]
