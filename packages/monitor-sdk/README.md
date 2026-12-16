# Browser Monitor SDK

Standalone browser-only telemetry client for the monitor API. It has no
Vue Router runtime dependency and does not import business APIs or session
types. The SDK sends `POST <baseUrl>/api/v1/events` with `{ events: [...] }`.

```ts
import { initialize } from '@3d-studio/monitor-sdk'

const monitor = initialize({
  baseUrl: 'http://127.0.0.1:4010',
  appName: 'studio-web', // 落到事件的 app 字段
  appId: 'studio-web-prod', // 落到 appId，多应用区分
  environment: import.meta.env.MODE,
  sampleRate: 1,
  reportIntervalMs: 10_000, // 上报间隔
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
  custom: { name: 'feature-used', properties: { feature: 'export', enabled: true } },
})

await monitor.flush()
monitor.stop() // Removes listeners and restores patched browser APIs.
```

## Page lifecycle and refresh

`page` events always carry the session fields written by the SDK:

| 字段                | 说明                                                   |
| ------------------- | ------------------------------------------------------ |
| `page.name`         | 归一化页面名称：路由名 > 文档标题 > 路径               |
| `page.enteredAt`    | 进入页面时间（ISO 8601）                               |
| `page.leftAt`       | 离开页面时间（`pagehide` / `beforeunload` / `stop()`） |
| `page.refreshAt`    | 本次进入由刷新触发时的刷新时间                         |
| `page.refreshCount` | 同一页面连续刷新次数                                   |
| `durationMs`        | 离开事件上的页面停留时长                               |

刷新判定：卸载时把 `{ leftAt, refreshCount, name }` 写入 `sessionStorage`
（key `monitor:page-session`），下次加载若在 15 秒内且页面名一致，则记为一次刷新。
路由切换只切分页面会话，不计为刷新。`enabled: false` disables collection.

The module also exports default-instance `start()`, `stop()`, `track()` and
`flush()` helpers. Events are sampled, privacy-sanitized, and held in a bounded
queue. Fetch/XHR instrumentation is disabled by default; it records only
method, status, success, and elapsed time. The SDK never reads network bodies
or transmits credentials, cookies, tokens, stacks, queries, or fragments.
Custom properties accept only bounded primitive values and sensitive property
names are discarded.

## Layout

```
src/
├── index.ts          # 公共 API
├── constants.ts      # 全部常量与脱敏正则
├── types/            # event · options · session 类型（无运行时代码）
├── core/             # 主流程 · 队列 · 会话 · 事件工厂 · 配置归一化
├── collectors/       # 生命周期 · 可见性 · 路由 · 错误 · 性能 · 网络
└── utils/            # 隐私清洗 · 时间 · 路由 · DOM · 存储 · ID
```
