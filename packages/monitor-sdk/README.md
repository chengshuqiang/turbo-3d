# Browser Monitor SDK

Standalone browser-only telemetry client for the monitor API. It has no
Vue Router runtime dependency and does not import business APIs or session
types. The SDK sends `POST <baseUrl>/api/v1/events` with `{ events: [...] }`.

```ts
import { initialize } from '@3d-studio/monitor-sdk'

const monitor = initialize({
  baseUrl: 'https://monitor.example',
  application: 'studio-web',
  environment: 'production',
  sampleRate: 0.25,
  flushIntervalMs: 10_000,
  batchSize: 20,
  maxQueueSize: 500,
  capturePerformance: true,
  captureErrors: true,
  captureApi: false, // Opt in to fetch/XHR timing explicitly.
  router, // Optional structural adapter implementing afterEach().
  vueApp: app, // Optional Vue app for its global error handler.
})

monitor.track({
  category: 'custom',
  custom: {
    name: 'feature-used',
    properties: { feature: 'export', enabled: true },
  },
})

await monitor.flush()
monitor.stop() // Removes listeners and restores patched browser APIs.
```

`enabled: false` disables collection. The module also exports default-instance
`start()`, `stop()`, `track()` and `flush()` helpers. Events are sampled,
privacy-sanitized, and held in a bounded queue. Fetch/XHR instrumentation is
disabled by default; it records only method, status, success, and elapsed time.
The SDK never reads network bodies or transmits credentials, cookies, tokens,
stacks, queries, or fragments. Custom properties accept only bounded primitive
values and sensitive property names are discarded.
