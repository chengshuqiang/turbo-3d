# syntax=docker/dockerfile:1

FROM node:24-bookworm-slim AS build
ENV HUSKY=0 \
    CI=true
RUN npm install -g pnpm@10.15.0
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml .npmrc ./
COPY apps/backend/api/package.json apps/backend/api/package.json
COPY apps/backend/auth/package.json apps/backend/auth/package.json
COPY apps/backend/monitor-api/package.json apps/backend/monitor-api/package.json
COPY apps/frontend/web/package.json apps/frontend/web/package.json
COPY apps/frontend/monitor-dashboard/package.json apps/frontend/monitor-dashboard/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/utils/package.json packages/utils/package.json
COPY packages/auth-jwt/package.json packages/auth-jwt/package.json
COPY packages/monitor-sdk/package.json packages/monitor-sdk/package.json
COPY packages/monitor-node/package.json packages/monitor-node/package.json

RUN pnpm install --frozen-lockfile
COPY . .

ARG VITE_API_BASE_URL=http://localhost:4000
ARG VITE_AUTH_BASE_URL=http://localhost:4020
ARG VITE_MONITOR_ENABLED=false
ARG VITE_MONITOR_API_BASE_URL=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_AUTH_BASE_URL=${VITE_AUTH_BASE_URL} \
    VITE_MONITOR_ENABLED=${VITE_MONITOR_ENABLED} \
    VITE_MONITOR_API_BASE_URL=${VITE_MONITOR_API_BASE_URL}

RUN pnpm --filter @3d-studio/shared build \
 && pnpm --filter @3d-studio/utils build \
 && pnpm --filter @3d-studio/monitor-sdk build \
 && pnpm --filter @3d-studio/web build

FROM nginx:1.27-alpine AS runtime
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/frontend/web/dist /usr/share/nginx/html
EXPOSE 80
