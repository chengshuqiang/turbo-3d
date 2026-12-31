# Operations, logging, and validation

## Local startup

Requires Node.js >= 22.12 and pnpm 10.x:

```powershell
pnpm install
Copy-Item .env.example apps/backend/auth/.env
Copy-Item .env.example apps/backend/api/.env
pnpm dev
```

The auth service generates its RSA key pair into `apps/backend/auth/keys` on
first start, so no secret has to be provided manually.

After migrating from the old single-service layout, run the one-off claim
script so historical projects without an owner belong to the earliest user.
It is idempotent and only reads the users file:

````powershell
pnpm --filter @3d-studio/api migrate:claim-projects apps/backend/auth/data/users.json
``` Start order matters only
for the first request: both the business API and the monitor API fetch the JWKS
document from the auth service, therefore the auth service must be reachable
before clients call protected endpoints.

For monitoring, copy the monitor environments and run the independent service:

```powershell
Copy-Item apps/backend/monitor-api/.env.example apps/backend/monitor-api/.env
Copy-Item apps/frontend/monitor-dashboard/.env.example apps/frontend/monitor-dashboard/.env
pnpm --filter @3d-studio/monitor-api dev
````

Monitoring is opt-in. Set `VITE_MONITOR_ENABLED=true` and the monitor API base
URL in `apps/frontend/web/.env` only when the independent monitor service is
running. The dashboard signs in with the same account as the modeling
workspace; no query token input is required.

## Log files

The auth service, business API, and monitor API write UTC-dated structured logs
to separate configured log directories. Auth and business API files use
`LOG_DIR/<type>/<type>-YYYY-MM-DD[.rotation].log`, with `app`, `access`,
`error`, and `security` categories. Defaults are 10 MiB per file and 30 days
retention. Monitor API logs use `MONITOR_LOG_DIR/<type>/YYYY-MM-DD-NNN.jsonl`,
with `app`, `access`, `ingestion`, and `error` categories. Defaults are 1 MiB
per file, at most 32 files per category, and 14 days retention.

Log and data directories are ignored by Git. No service may log passwords,
cookies, refresh tokens, access tokens, authorization headers, request bodies,
or file contents. `pino` redaction covers `authorization`, `cookie`, and
`set-cookie`; access logs record route templates and request metadata only.

## API contract endpoints

- Auth service: `GET /api/v1/auth/.well-known/jwks.json`, `GET /health`
- Business API: `/api/v1/openapi.json`
- Monitor API: `/openapi.json`

All are generated from service schemas. See [API documentation](./api-docs.md).

## Deployment

Build all packages from the repository root, then run each service separately:

```powershell
pnpm build
pnpm --filter @3d-studio/auth start
pnpm --filter @3d-studio/api start
pnpm --filter @3d-studio/monitor-api start
```

Serve `apps/frontend/web/dist` and `apps/frontend/monitor-dashboard/dist` as
static files. The web app calls the backend through same-origin relative paths
(`/api/v1/...`), so the reverse proxy must forward `/api/v1/auth/` to the auth
service and `/api/v1/` to the business API (see `deploy/nginx.conf`); in
development the same mapping lives in `vite.config.ts` under `server.proxy`.
Set `VITE_AUTH_BASE_URL`, `VITE_MONITOR_API_BASE_URL`, and
`VITE_MONITOR_ENABLED` at build time. In
production the auth service requires HTTPS, `COOKIE_SECURE=true`, a
`COOKIE_DOMAIN` shared by both frontends (same parent domain), and
`TRUST_PROXY_HOPS` matching the trusted reverse proxy. Keep
`apps/backend/auth/{data,keys,logs}` and `apps/backend/api/{data,logs}` on
persistent storage writable only by the service account.

Do not share data directories between multiple instances. Refresh sessions are
stored as local JSON and assume a single auth instance. The monitor API is a
separate deployment with its own `MONITOR_DATA_DIR` and `MONITOR_LOG_DIR`; it
does not need access to business data. Its ingestion endpoint is intentionally
public and bounded; reads require an Access Token, or the optional static
`MONITOR_QUERY_TOKEN` that must never be shipped to browsers.

## GitHub Actions and container images

`.github/workflows/ci-cd.yml` runs `lint`, `typecheck`, `test`, and `build` on
every push to `main`, every pull request, and manual dispatch. After those
checks pass it builds four images from the root build context:

- `ghcr.io/<owner>/<repo>-auth`
- `ghcr.io/<owner>/<repo>-api`
- `ghcr.io/<owner>/<repo>-monitor-api`
- `ghcr.io/<owner>/<repo>-web`

Images are published to GitHub Container Registry for pushes, tags, and manual
dispatch; pull requests build without pushing. Tags include the branch name,
Git tag, short commit SHA, and `latest` on the default branch.

Configure these repository variables before publishing the web image:

| Variable                    | Purpose                                                                           |
| --------------------------- | --------------------------------------------------------------------------------- |
| `VITE_AUTH_BASE_URL`        | Auth origin used by the monitor dashboard, for example `https://auth.example.com` |
| `VITE_MONITOR_ENABLED`      | Set to `true` to enable browser monitoring                                        |
| `VITE_MONITOR_API_BASE_URL` | Public monitor API origin, required when enabled                                  |

Vite bakes these values into the static bundle at build time. The deployment
example in `deploy/docker-compose.yml` pulls the images and persists auth, API,
and monitor data/key/log volumes:

```powershell
Copy-Item deploy/.env.example deploy/.env
# Set COOKIE_SECURE / WEB_ORIGIN / optional MONITOR_QUERY_TOKEN in deploy/.env
docker compose --env-file deploy/.env -f deploy/docker-compose.yml up -d
```

GHCR packages are private by default: either make the packages public or run
`docker login ghcr.io` on the deployment host with a token that has
`read:packages`.

## Troubleshooting

- **401 on project requests**: the Access Token is missing, expired, or has the
  wrong audience. The web client refreshes once automatically; if it still
  fails, the refresh cookie is gone and the user must sign in again.
- **403 on refresh/logout**: the request lacks the `x-3d-studio-client` header
  or the Origin is not in `CORS_ORIGINS`.
- **SSO not working across web and dashboard**: both origins must share the same
  host (cookies ignore ports). Different hosts require a shared
  `COOKIE_DOMAIN` and a same-site deployment.
- **JWKS fetch failures**: the auth service must be reachable from the API and
  monitor API at `JWT_JWKS_URL` / `MONITOR_JWT_JWKS_URL`; public keys are
  cached for 10 minutes.
- **GLB import rejected**: only self-contained glTF 2.0 binary files up to
  20 MiB are accepted; external textures and `.gltf`/`.obj`/`.stl` are not.
- **Generation task is failed**: no real image-to-3D provider is configured;
  the failure is intentional and is not a transient error.
- **Default car project missing**: request `GET /projects` while authenticated;
  seeding only runs when the account has zero projects.
- **Monitor events absent**: verify `VITE_MONITOR_ENABLED`, the monitor base URL,
  the CORS allowlist, and the monitor service health endpoint.
- **`Query bearer token required or invalid` on monitor queries**: the monitor API
  has no JWT verification configured. Set `MONITOR_JWT_JWKS_URL` (plus issuer and
  audience) and restart it; a static `MONITOR_QUERY_TOKEN` alone only accepts the
  static token, not browser Access Tokens.
- **Log files not created**: confirm `LOG_TO_FILE=true` /
  `MONITOR_LOG_DIR`, and that the process can write to the configured directory.

## Validation commands

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm format:check
```

Focused package checks are available with `pnpm --filter <package> lint`,
`typecheck`, `test`, and `build`. The root `test` command runs workspace Vitest
packages; the monitor API uses Node's test runner through its package script.

## Known limitations

- The three-view generation task is not connected to a real AI provider.
- Only self-contained GLB import/export is supported.
- Business and refresh-session data use local JSON storage, not a shared
  database; run a single instance per data directory.
- Access Tokens last 30 minutes and Refresh Tokens 7 days; there is no
  remember-me toggle or per-device session management UI.
- The monitor API intentionally has a public, bounded ingestion endpoint;
  protect the optional static query token and expose the service only behind
  appropriate network controls in production.
