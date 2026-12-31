# Monitor API

Standalone telemetry service. It has its own environment, event storage, query credential, and logs; it does not import business authentication, users, projects, repositories, or database modules.

## Run

Copy `.env.example` to `.env`. Point `MONITOR_JWT_JWKS_URL` at the auth service JWKS endpoint so dashboard queries can use Access Tokens; a static `MONITOR_QUERY_TOKEN` is optional and only needed for scripts. Then run from the monorepo root:

```powershell
pnpm --filter @3d-studio/monitor-api dev
```

Default listener: `127.0.0.1:4010`. The browser SDK posts without cookies or authorization headers; its origin must be listed in `MONITOR_CORS_ORIGINS`. The query endpoints accept `Authorization: Bearer <Access Token>` issued by the auth service for the `3d-studio-monitor-api` audience, or the optional static `MONITOR_QUERY_TOKEN`. Never place the static token in a frontend environment.

## API

- `GET /api/v1/health` reports service and storage health.
- `POST /api/v1/events` accepts `{ "events": [MonitorEvent, ...] }` and returns `202`. No credential is required; input is strictly schema-validated and bounded.
- `GET /api/v1/events?from=YYYY-MM-DD&to=YYYY-MM-DD&category=...&app=...&limit=...` returns newest-first accepted events. The date range is required and limited to 31 UTC days; `limit` is 1–500 (default 100). An Access Token for the monitor audience (or the optional static query token) is required.
- `GET /openapi.json` serves the OpenAPI 3.0 document, with event components generated from the runtime Zod schemas.

Events support `page`, `route`, `performance`, `js-error`, `resource-error`, `api`, and `custom` categories. Extra fields are rejected. `appId` identifies one application under the same `app`. Page events may carry session fields `name`, `enteredAt`, `leftAt`, `refreshAt`, and `refreshCount` (ISO 8601 timestamps, integer refresh count). The API does not accept or persist cookies, credentials, user/session IDs, form data, request/response bodies, or arbitrary request headers. Page paths must not include query strings or fragments; custom property keys are checked against a sensitive-field denylist.

## Layout

```
src/
├── server.ts           # 进程入口与优雅退出
├── app.ts              # Express 装配
├── config.ts           # 环境变量解析
├── constants.ts        # 全部常量与限额
├── types/              # 类型：config · domain · http · query · storage
├── schemas/            # zod 契约：事件与查询参数
├── middleware/         # requestId · 访问日志 · 限流 · Bearer · 错误出口
├── routes/             # health · events
├── utils/              # 日期 · 常量时间比较 · HTTP 辅助
├── storage.ts          # JSONL 分区存储与日志轮转
└── openapi.ts          # OpenAPI 文档
```

Limits: 100 events per batch, 128 KiB per request, 16 KiB per event, 120 requests per minute per client, 50 MiB of stored events per UTC day, and 31 days per query. Data is appended to `<MONITOR_DATA_DIR>/YYYY-MM-DD/events.jsonl`; expired UTC date partitions are removed according to `MONITOR_DATA_RETENTION_DAYS`.

## Logs

Logs are separate from business logs and stored as structured JSONL under `<MONITOR_LOG_DIR>/<type>/YYYY-MM-DD-NNN.jsonl`. Categories include `app`, `access`, `ingestion`, and `error`. Files rotate at `MONITOR_LOG_MAX_FILE_BYTES`; at most 32 files per category are retained, and date-based cleanup follows `MONITOR_LOG_RETENTION_DAYS` (default 14 days). Dates use UTC. Access logs include a generated request ID, method, route template, status, duration, and accepted event count only; they do not contain query values, event payloads, client IPs, or authorization headers.

## Configuration

See `.env.example`. `MONITOR_*` variables are namespaced to keep this process independent:

- `MONITOR_HOST`, `MONITOR_PORT`, `MONITOR_CORS_ORIGINS`
- `MONITOR_DATA_DIR`, `MONITOR_DATA_RETENTION_DAYS`
- `MONITOR_LOG_DIR`, `MONITOR_LOG_LEVEL`, `MONITOR_LOG_MAX_FILE_BYTES`, `MONITOR_LOG_RETENTION_DAYS`
- `MONITOR_MAX_REQUEST_BYTES`, `MONITOR_MAX_DAILY_DATA_BYTES`
- `MONITOR_RATE_WINDOW_MS`, `MONITOR_RATE_MAX_REQUESTS`
- `MONITOR_JWT_JWKS_URL`, `MONITOR_JWT_ISSUER`, `MONITOR_JWT_AUDIENCE` (Access Token verification)
- `MONITOR_QUERY_TOKEN` (optional static token; when set, at least 32 characters and not a placeholder)

Run checks independently with `pnpm --filter @3d-studio/monitor-api lint`, `typecheck`, `test`, and `build`.
