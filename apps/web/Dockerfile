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

ARG VITE_API_BASE_URL=http://localhost:4000
ARG VITE_MONITOR_ENABLED=false
ARG VITE_MONITOR_API_BASE_URL=
ENV VITE_API_BASE_URL=${VITE_API_BASE_URL} \
    VITE_MONITOR_ENABLED=${VITE_MONITOR_ENABLED} \
    VITE_MONITOR_API_BASE_URL=${VITE_MONITOR_API_BASE_URL}

RUN pnpm --filter @3d-studio/shared build \
 && pnpm --filter @3d-studio/monitor-sdk build \
 && pnpm --filter @3d-studio/web build

FROM nginx:1.27-alpine AS runtime
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web/dist /usr/share/nginx/html
EXPOSE 80
