# Operations, logging, and validation

## Local startup

Requires Node.js >= 22.12 and pnpm 10.x:

```powershell
pnpm install
Copy-Item .env.example apps/api/.env
pnpm dev
```

Set a unique `SESSION_SECRET` in `apps/api/.env` before using authentication.
For monitoring, copy `apps/monitor-api/.env.example` to
`apps/monitor-api/.env`, set a unique `MONITOR_QUERY_TOKEN`, then run:

```powershell
pnpm --filter @3d-studio/monitor-api dev
```

Monitoring is opt-in. Set `VITE_MONITOR_ENABLED=true` and the monitor API base
URL in `apps/web/.env` only when the independent monitor service is running.

## Log files

Both services write UTC-dated structured logs to separate configured log
directories. Business API files use
`LOG_DIR/<type>/<type>-YYYY-MM-DD[.rotation].log`, with `app`, `access`,
`error`, and `security` categories. Defaults are 10 MiB per file and 30 days
retention. Monitor API logs use
`MONITOR_LOG_DIR/<type>/YYYY-MM-DD-NNN.jsonl`, with `app`, `access`,
`ingestion`, and `error` categories. Defaults are 1 MiB per file, at most 32
files per category, and 14 days retention.

Log and data directories are ignored by Git. Neither service should log
passwords, cookies, session identifiers, tokens, API keys, request bodies, or
file contents. Business logs include request IDs; monitoring access logs
record route templates and request metadata without payloads or client IPs.

## API contract endpoints

- Business API: `/api/v1/openapi.json`
- Monitor API: `/openapi.json`

Both are generated from service schemas. See [API documentation](./api-docs.md).

## Deployment

Build all packages from the repository root, then run each service separately:

```powershell
pnpm build
pnpm --filter @3d-studio/api start
pnpm --filter @3d-studio/monitor-api start
```

Serve `apps/web/dist` as static files from a web server or CDN. Set
`VITE_API_BASE_URL` at build time to the public business API origin and set
`VITE_MONITOR_ENABLED` / `VITE_MONITOR_API_BASE_URL` only when the monitor
service is deployed. In production the business API requires a unique
`SESSION_SECRET`, HTTPS, `NODE_ENV=production` for Secure cookies, and a
`TRUST_PROXY_HOPS` value matching the trusted reverse proxy. Keep the
`apps/api/data` and `apps/api/logs` directories on persistent storage and
writable only by the service account.

Do not share the business data directory between multiple API processes. The
monitor API is a separate deployment with its own `MONITOR_DATA_DIR` and
`MONITOR_LOG_DIR`; it does not need access to business data. Expose its
ingestion endpoint only where browsers can reach it, require a distinct
`MONITOR_QUERY_TOKEN` for reads, and never place that token in frontend
environment variables.

## GitHub Actions and container images

`.github/workflows/ci-cd.yml` runs `lint`, `typecheck`, `test`, and `build` on
every push to `main`, every pull request, and manual dispatch. After those
checks pass it builds three images from the root build context:

- `ghcr.io/<owner>/<repo>-api`
- `ghcr.io/<owner>/<repo>-monitor-api`
- `ghcr.io/<owner>/<repo>-web`

Images are published to GitHub Container Registry for pushes, tags, and manual
dispatch; pull requests build without pushing. Tags include the branch name,
Git tag, short commit SHA, and `latest` on the default branch.

Configure these repository variables before publishing the web image:

| Variable                    | Purpose                                                           |
| --------------------------- | ----------------------------------------------------------------- |
| `VITE_API_BASE_URL`         | Public business API origin, for example `https://api.example.com` |
| `VITE_MONITOR_ENABLED`      | Set to `true` to enable browser monitoring                        |
| `VITE_MONITOR_API_BASE_URL` | Public monitor API origin, required when enabled                  |

Vite bakes these values into the static bundle at build time. Changing the
public origins requires rebuilding and republishing the web image. The monitor
`MONITOR_QUERY_TOKEN` is a runtime secret and must never be added to these
variables.

The deployment example in `deploy/docker-compose.yml` pulls the three images
and persists API and monitor data/log volumes:

```powershell
Copy-Item deploy/.env.example deploy/.env
# Fill SESSION_SECRET and MONITOR_QUERY_TOKEN in deploy/.env
docker compose --env-file deploy/.env -f deploy/docker-compose.yml up -d
```

`SESSION_SECRET` and `MONITOR_QUERY_TOKEN` must be independent random values of
at least 32 characters. GHCR packages are private by default: either make the
packages public or run `docker login ghcr.io` on the deployment host with a
token that has `read:packages`.

## Troubleshooting

- **401 on project requests**: restore the session with `GET /auth/me`;
  anonymous sessions cannot read projects.
- **403 on writes**: fetch a fresh CSRF token and send it in `x-csrf-token`.
- **GLB import rejected**: only self-contained glTF 2.0 binary files up to
  20 MiB are accepted; external textures and `.gltf`/`.obj`/`.stl` are not.
- **Generation task is failed**: no real image-to-3D provider is configured;
  the failure is intentional and is not a transient error.
- **Default car project missing**: request `GET /projects` while authenticated;
  seeding only runs when the account has zero projects.
- **Monitor events absent**: verify `VITE_MONITOR_ENABLED`, the monitor base URL,
  the CORS allowlist, and the monitor service health endpoint.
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
`typecheck`, `test`, and `build`. The root `test` command runs workspace
Vitest packages; the monitor API uses Node's test runner through its package
script.

## Known limitations

- The three-view generation task is not connected to a real AI provider.
- Only self-contained GLB import/export is supported.
- Business data is local JSON storage, not a multi-instance shared database.
- The monitor API intentionally has a public, bounded ingestion endpoint;
  protect its query token and expose it only behind appropriate network
  controls in production.
