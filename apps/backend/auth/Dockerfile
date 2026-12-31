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
RUN pnpm --filter @3d-studio/shared build \
 && pnpm --filter @3d-studio/utils build \
 && pnpm --filter @3d-studio/auth-jwt build \
 && pnpm --filter @3d-studio/monitor-node build \
 && pnpm --filter @3d-studio/auth build

FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=4020
WORKDIR /app

COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
COPY --from=build /app/packages/shared ./packages/shared
COPY --from=build /app/packages/utils ./packages/utils
COPY --from=build /app/packages/auth-jwt ./packages/auth-jwt
COPY --from=build /app/packages/monitor-node ./packages/monitor-node
COPY --from=build /app/apps/backend/auth ./apps/backend/auth

RUN mkdir -p /app/apps/backend/auth/data /app/apps/backend/auth/logs /app/apps/backend/auth/keys \
 && chown -R node:node /app/apps/backend/auth/data /app/apps/backend/auth/logs /app/apps/backend/auth/keys

WORKDIR /app/apps/backend/auth
USER node
EXPOSE 4020
CMD ["node", "dist/server.js"]
