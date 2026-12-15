# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS build
ENV HUSKY=0 \
    CI=true
RUN npm install -g pnpm@10.15.0
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/api/package.json apps/api/package.json
COPY apps/monitor-api/package.json apps/monitor-api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/monitor-sdk/package.json packages/monitor-sdk/package.json

RUN pnpm install --frozen-lockfile
COPY . .
RUN pnpm --filter @3d-studio/monitor-api build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    MONITOR_HOST=0.0.0.0 \
    MONITOR_PORT=4010
WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/apps/monitor-api ./apps/monitor-api

RUN mkdir -p /app/apps/monitor-api/data /app/apps/monitor-api/logs \
 && chown -R node:node /app/apps/monitor-api/data /app/apps/monitor-api/logs

WORKDIR /app/apps/monitor-api
USER node
EXPOSE 4010
CMD ["node", "dist/server.js"]
