# Architecture

## Workspace

The repository is a pnpm 10 workspace managed by Turborepo. Applications are
split by role: `apps/frontend/*` holds browser clients, `apps/backend/*` holds
services.

Frontend:

- `apps/frontend/web`: Vue 3, TypeScript, Pinia, Element Plus, and Three.js.
- `apps/frontend/monitor-dashboard`: React 18, antd, and ECharts.

Backend:

- `apps/backend/auth`: standalone authentication service. Owns users, bcrypt
  password hashes, JWT signing keys, refresh sessions, JWKS, login/register
  rate limits, and security logging.
- `apps/backend/api`: business API. Verifies Access Tokens through the auth
  service JWKS, owns projects, project assets, and generation task records.
- `apps/backend/monitor-api`: independent telemetry ingestion/query service
  with its own data, environment, and log directories.

Shared packages:

- `packages/shared`: API contracts and cross-layer limits, including the
  authentication constants (cookie name/path, audiences, token TTLs).
- `packages/auth-jwt`: jose-based signer, Access/Refresh verifiers, and a JWKS
  cache shared by the auth service, business API, and monitor API.
- `packages/monitor-sdk`: browser-only telemetry client with no dependency on
  business authentication or API modules.
- `packages/utils`: cross-application utilities (date formatting, file IO).

The monitor subsystem does not import business repositories, user/project
models, or authentication modules. Browser telemetry is sent without cookies
or business authorization headers. Monitor reads are authorized by an Access
Token issued for the `3d-studio-monitor-api` audience, or by an optional static
`MONITOR_QUERY_TOKEN` for scripts.

## Authentication flow

```text
web / dashboard ──login──► auth service ──► Access JWT (memory) + Refresh Cookie
        │                                              │
        └──Authorization: Bearer <JWT>──► api / monitor-api ──JWKS──► auth
```

- Access Tokens are kept in memory only; the long-lived credential is the
  HttpOnly refresh cookie scoped to `/api/v1/auth`.
- Cookies are host-scoped, not port-scoped, so the two frontends share the same
  refresh cookie on one host; this is what makes SSO work without redirects.
- Refresh rotates the token on every call and revokes the whole token family on
  replay outside the concurrency grace window.

## Web organization

The web application keeps shared API clients, stores, composables, Three.js
wrappers, utilities, and types in `apps/frontend/web/src`. Page composition is
grouped under `src/pages/auth` and `src/pages/workspace`; page-specific
components and hooks live beside their page. A page may add its own `hooks/`,
`services/`, `css/`, `utils/`, and `types/` directories when it has page-only
logic; cross-page behavior belongs in the top-level `api`, `stores`,
`composables`, `utils`, `types`, or shared components. Page entry components
should compose modules rather than own every API call, business rule, or 3D
lifecycle.

The 3D scene state is the single source of truth in Pinia. Vue components pass
state to the viewport; Three.js reports selection and completed transforms
back to the store. Components do not create or mutate Three.js resources
directly.

The monitor dashboard keeps authentication state in `hooks/use-auth.ts`
(React state) and the in-memory token in `api/token.ts`; components only
compose.

The first project list request for an account with zero projects creates one
default car project whose objects follow the editor scene schema. The business
API owns this idempotent seeding; the Web client only lists projects on
workspace entry so the default appears in the project library.

## Backend layers

`apps/backend/auth/src/modules/<module>` and `apps/backend/api/src/modules/<module>`
separate routes, controllers, services, repositories, DTO validation, and
persistence models. Routes map middleware and endpoints; controllers translate
HTTP input/output; services implement business rules and ownership checks;
repositories own persistent access. Shared middleware, configuration, common
errors, and OpenAPI assembly live outside modules.

The auth service persists users and refresh sessions as JSON files under its
own `DATA_DIR`, and generates an RSA key pair under `JWT_KEYS_DIR` on first
start. The business API keeps project scene JSON and binary assets under its
own data directory. Access to projects, assets, and tasks is scoped to the JWT
subject.

## Tests

Tests live in each package's `test/` directory, not beside production source.
Web tests are grouped under `apps/frontend/web/test/unit/` by API, store,
utility, Three.js, and import/export modules. Backend suites live under
`apps/backend/auth/test/`, `apps/backend/api/test/`, and
`apps/backend/monitor-api/test/`. Monitor SDK tests sit in
`packages/monitor-sdk/test/`. Test files must be discoverable from each
package's `test` script, and fixtures must be synthetic without local user data
or production credentials.
