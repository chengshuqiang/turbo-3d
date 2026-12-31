# Project documentation

This directory is the maintained overview of architecture, APIs, operations,
and 3D file behavior. The root [README](../README.md) remains the quick-start
and product overview.

- [Architecture and module boundaries](./architecture.md)
- [开发网关（Node.js + Express）](./dev-gateway.md)
- [SSO login and JWT dual-token authentication](./authentication.md)
- [SSO and JWT design record](./sso-auth-design.md)
- [Business and monitor API references](./api-docs.md)
- [3D generation, import, and export](./3d-files.md)
- [Monitoring architecture](./monitor-architecture.md)
- [Monitoring SDK and privacy](./monitoring.md)
- [Operations, logging, and validation](./operations.md)

The API references link to OpenAPI documents generated from the running
services. Keep these documents and the implementation synchronized whenever
an endpoint, validation rule, or data-retention policy changes.
