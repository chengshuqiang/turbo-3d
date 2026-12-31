# Monitoring SDK and privacy

## Browser integration

The independent SDK package is `@3d-studio/monitor-sdk`. The Web app initializes
it only when both `VITE_MONITOR_ENABLED=true` and
`VITE_MONITOR_API_BASE_URL` are set. Example values are in the root
`.env.example`; copy the relevant frontend variables to
`apps/frontend/web/.env`. The monitor API CORS allowlist must include the Web
origin.

The current Web integration captures page lifecycle, browser performance and
JavaScript/Vue errors. API timing capture is explicitly disabled:
`captureApi: false`. The SDK supports opt-in fetch/XHR timing, but it does not
exclude monitor ingestion URLs from instrumented application requests. Keep API
capture disabled unless that behavior is specifically addressed. The SDK's
default sender bypasses its own fetch instrumentation.

Every `page` event carries the session fields written by the SDK:
`page.name`, `page.enteredAt`, `page.leftAt`, `page.refreshAt`,
`page.refreshCount`, plus `durationMs` on leave events. A reload is detected by
a `sessionStorage` marker (`monitor:page-session`) written on unload and
consumed on the next load within 15 seconds for the same page name. Route
changes only split the page session; they are not counted as reloads.

The SDK has bounded queues and batches and does not read form values, request
bodies, response bodies, cookies, or authorization headers. Events are
sanitized before transmission; query strings and fragments are not included
in page paths. Monitoring failures must not block business UI.

See [the monitoring architecture](./monitor-architecture.md) for the full
diagrams, field tables, and configuration reference, and
[the dashboard README](../apps/frontend/monitor-dashboard/README.md) for the
real-API-only dashboard.

## Monitor service

The monitor API runs independently on `127.0.0.1:4010` by default, with its own
`MONITOR_*` environment, data directory, log directory, rate limits, and
retention settings. Browser ingestion is unauthenticated by design and
bounded by schema validation, request/batch limits, rate limits, and a daily
storage cap. Read-only event queries require an Access Token issued by the
auth service (or the optional static `MONITOR_QUERY_TOKEN` for scripts); the
static token is never placed in a frontend environment.

Events are stored as UTC daily JSONL partitions. The default data retention is
30 days. Logs are separate structured JSONL files categorized by `app`,
`access`, `ingestion`, and `error`; they rotate by size and are cleaned by UTC
date and retention policy. The default log retention is 14 days.

See [the monitor API README](../apps/backend/monitor-api/README.md) and
[API documents](./api-docs.md) for all limits and endpoint details.
