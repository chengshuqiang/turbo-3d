# Architecture

## Workspace

The repository is a pnpm 10 workspace managed by Turborepo:

- `apps/web`: Vue 3, TypeScript, Pinia, Element Plus, and Three.js.
- `apps/api`: Express 5 business API, local JSON persistence, authentication,
  project files, and generation task records.
- `apps/monitor-api`: independent telemetry ingestion/query service and
  independent data, environment, and log directories.
- `packages/shared`: business API types and cross-layer limits.
- `packages/monitor-sdk`: browser-only telemetry client. It has no dependency
  on business authentication or API modules.

The monitor API does not import business repositories, user/project models,
database connections, or sessions. The browser SDK sends telemetry without
cookies or business authorization headers. Its event query API uses a separate
server-side `MONITOR_QUERY_TOKEN`.

## Web organization

The web application keeps shared API clients, stores, composables, Three.js
wrappers, utilities, and types in `apps/web/src`. Page composition is grouped
under `src/pages/auth` and `src/pages/workspace`; page-specific components and
hooks live beside their page. A page may add its own `hooks/`, `services/`,
`css/`, `utils/`, and `types/` directories when it has page-only logic;
cross-page behavior belongs in the top-level `api`, `stores`, `composables`,
`utils`, `types`, or shared components. Page entry components should compose
modules rather than own every API call, business rule, or 3D lifecycle.
Reusable behavior remains in the shared directories. New code should follow
this gradual structure rather than move unrelated modules wholesale.

The 3D scene state is the single source of truth in Pinia. Vue components pass
state to the viewport; Three.js reports selection and completed transforms
back to the store. Components do not create or mutate Three.js resources
directly.

The first project list request for an account with zero projects creates one
default car project whose objects follow the editor scene schema. The business
API owns this idempotent seeding; the Web client only lists projects on
workspace entry so the default appears in the project library.

## Business API layers

`apps/api/src/modules/<module>` separates routes, controllers, services,
repositories, DTO validation, and persistence models. Routes map middleware
and endpoints; controllers translate HTTP input/output; services implement
business rules and ownership checks; repositories own persistent access.
Shared middleware, configuration, common errors, and OpenAPI assembly live
outside modules.

The API persists user records, sessions, and project scene JSON under its
configured data directory. Binary assets are stored separately and referenced
by resource ID from scene objects. Project, asset, and task access is scoped
to the authenticated owner.

## Tests

Tests live in each package's `test/` directory, not beside production source.
Web tests are grouped under `apps/web/test/unit/` by API, store, utility,
Three.js, and import/export modules. Business API tests are under
`apps/api/test/` with module-oriented names such as `auth-api.test.ts`,
`project-api.test.ts`, `project-assets-api.test.ts`, and
`logging/daily-log-stream.test.ts`. Monitor API and SDK tests are under their
respective package-level `test/` directories. Test files must be discoverable
from each package's `test` script, and fixtures must be synthetic without local
user data or production credentials.
