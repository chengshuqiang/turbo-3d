# 前端监控架构（Node.js 实现）

面向「通用前端监控」的完整架构说明：浏览器端 SDK 采集页面生命周期、刷新、报错与性能数据，
Node.js（Express 5）服务端校验入库，React 大屏消费数据。

- SDK：`packages/monitor-sdk`（`@3d-studio/monitor-sdk`）
- 服务端：`apps/monitor-api`（`@3d-studio/monitor-api`）
- 大屏：`apps/monitor-dashboard`（React 18 + Vite + Ant Design）

两个 TypeScript 包都按「类型 `src/types/` · 常量 `src/constants.ts` · 实现分层」组织，
类型不进实现文件、常量不散落、异步流程不进组件。

## 1. 总体架构

```mermaid
flowchart LR
  subgraph Browser["浏览器：业务页面"]
    APP["业务应用<br/>Vue 3 / React 18"]
    SDK["@3d-studio/monitor-sdk"]
    APP --> SDK
    SDK --> C1["页面会话采集<br/>page · route"]
    SDK --> C2["错误采集<br/>js-error · resource-error"]
    SDK --> C3["性能与接口采集<br/>performance · api"]
    SDK --> C4["有界队列 + 批量上报<br/>sampleRate · batchSize · reportIntervalMs"]
    SDK -.-> C5["采集器挂载 / 卸载<br/>stop() 完整还原"]
  end

  C4 -->|"POST /api/v1/events<br/>无凭证 · keepalive · JSON"| API["monitor-api<br/>Express 5 + Node.js"]

  subgraph Server["Node.js 服务端"]
    API --> S1["请求上下文 requestId<br/>helmet · CORS · 限流"]
    S1 --> S2["zod 严格校验<br/>敏感字段拒绝"]
    S2 --> S3["按 UTC 日期分片 JSONL<br/>data/YYYY-MM-DD/events.jsonl"]
    S3 --> S4["结构化日志<br/>logs/access · logs/error"]
    S3 --> S5["只读查询<br/>GET /api/v1/events（Bearer）"]
  end

  S5 --> DASH["监控大屏<br/>React 18 + Vite + Ant Design"]
  S5 --> OAS["OpenAPI 3.0<br/>/openapi.json"]
```

关键约束：

- 采集通道与查询通道分离：写事件不要求凭证，读事件必须携带独立 `MONITOR_QUERY_TOKEN`。
- 服务端不保存请求体、Cookie、Authorization；SDK 也不读取这些内容。
- 单日数据量与字段长度都有上限，超限直接拒绝，不做静默截断入库。

## 2. SDK 模块分层：内核 + 插件

```mermaid
flowchart TB
  subgraph Entry["实例层"]
    IDX["index.ts<br/>initialize · start · stop · track · flush"]
    BM["core/browser-monitor.ts<br/>Instance = 内核 + 默认插件"]
  end

  subgraph Kernel["内核 core/（公共基础逻辑）"]
    RO["resolve-options.ts<br/>配置初始化 · 默认值 · 上限收敛"]
    EF["event-factory.ts<br/>数据格式化与清洗"]
    PS["page-session.ts<br/>PV 会话 · 刷新判定"]
    EQ["event-queue.ts<br/>有界队列 · 批量 / 立即上报"]
    TR["transport.ts<br/>sendBeacon → XMLHttpRequest → fetch"]
    DD["dedupe.ts<br/>会话级错误去重"]
    EID["utils/error-id.ts<br/>错误唯一 ID"]
  end

  subgraph Plugins["插件 plugins/:每个小功能独立挂载"]
    PG["page.ts<br/>页面生命周期 · 路由"]
    ER["errors.ts<br/>JS / Promise / Vue 错误"]
    PF["performance.ts<br/>首屏性能"]
    AP["api.ts<br/>fetch / XHR 数据"]
  end

  subgraph Collectors["采集器层（纯 DOM / API 插桩）"]
    L["lifecycle.ts"]
    V["visibility.ts"]
    R["router.ts"]
    E["errors.ts"]
    P["performance.ts"]
    N["network.ts"]
  end

  subgraph Foundation["基础层"]
    T["types/<br/>event · options · plugin · session"]
    K["constants.ts<br/>阈值 · 长度上限 · 脱敏正则"]
    U["utils/<br/>privacy · time · route · dom · storage · hash · device"]
  end

  IDX --> BM
  BM --> RO
  BM --> PS
  BM --> EF
  BM --> EQ
  BM --> DD
  DD --> EID
  EQ --> TR
  BM --> PG
  BM --> ER
  BM --> PF
  BM --> AP
  PG --> L
  PG --> R
  ER --> E
  PF --> P
  AP --> N
  V --> BM
  BM --> T
  U --> K
```

约定：

- **内核**只放所有插件共用的公共逻辑：配置初始化、事件格式化、页面会话、队列与上报通道、
  错误去重；不感知具体业务能力。
- **插件**是一个个独立能力（页面、错误、性能、接口…），实现 `MonitorPlugin.install(kernel)`，
  返回的函数在 `stop()` 时执行清理；插件只能通过 `KernelApi` 接触内核。
- 采集器只依赖 `EventSink.track()` / `ErrorEventSink.reportError()`，不直接操作队列。
- `types/` 只有类型声明（`import type`），没有任何运行时代码。
- `constants.ts` 只有常量，阈值与长度上限禁止写成魔鬼数字。

### 2.1 上报通道与时机

```mermaid
flowchart LR
  A["事件"] --> B{"sendBeacon 可用<br/>且 ≤ 64 KB?"}
  B -->|"是"| C["navigator.sendBeacon<br/>application/json Blob"]
  B -->|"否 / 返回 false"| D["XMLHttpRequest POST"]
  D -->|"失败 / 不可用"| E["fetch(keepalive)"]
```

| 数据             | 上报时机                                                                         |
| ---------------- | -------------------------------------------------------------------------------- |
| PV、错误、自定义 | 触发后立即上报（`push(event, immediate)`）                                       |
| 性能数据         | 等待页面 `load`、navigation timing 采集完成后上报                                |
| API 请求数据     | 本地暂存，攒够 `apiBatchSize`（默认 10）条触发；可见性变化、页面关闭前统一 flush |
| 点击等其他数据   | 与 API 数据相同：本地暂存 + 批量阈值 + 卸载前 flush                              |

`reportIntervalMs` 仅作为兜底定时器，防止低频事件长期滞留；队列仍受 `batchSize` 与
`maxQueueSize` 约束，失败时回填并丢弃最旧事件。

## 3. 页面生命周期与刷新判定

### 3.1 时序

```mermaid
sequenceDiagram
  autonumber
  participant B as 浏览器
  participant S as PageSession
  participant Q as 事件队列
  participant A as monitor-api

  B->>S: start()：读取 sessionStorage 刷新标记
  alt 标记存在 · 间隔 ≤ 15s · 页面名一致
    S->>S: refreshAt = now，refreshCount + 1
  else 首次进入
    S->>S: enteredAt = now，refreshCount = 0
  end
  S->>Q: page 事件（name / enteredAt / refreshAt / refreshCount）
  Q->>A: 立即 POST /api/v1/events

  B->>S: 路由切换（router.afterEach）
  S->>Q: 上一页 page 事件（leftAt + durationMs）
  S->>Q: route 事件（path / routeName）
  S->>S: 新页面 enteredAt = now
  S->>Q: 新页面 page 事件

  B->>S: pagehide / beforeunload
  S->>S: 写入刷新标记（leftAt / refreshCount / name）
  S->>Q: page 事件（leftAt + durationMs）
  Q->>A: 立即 flush（keepalive）
```

### 3.2 状态机

```mermaid
stateDiagram-v2
  state "进入页面" as Enter
  state "活跃" as Active
  state "已离开" as Left
  state "刷新进入" as Reloaded

  [*] --> Enter: start()
  Enter --> Active: 记录 enteredAt / refreshCount
  Active --> Active: 路由切换：旧页 leftAt，新页新 enteredAt
  Active --> Left: pagehide · beforeunload · stop()
  Left --> Active: pageshow（bfcache 恢复，撤销 leftAt）
  Left --> Reloaded: 重新加载且命中刷新标记
  Reloaded --> Active: refreshAt + refreshCount 上报后继续采集
  Left --> [*]
```

### 3.3 刷新如何判定

1. 页面卸载（`pagehide` / `beforeunload` / `stop()`）时，把 `{ leftAt, refreshCount, name }` 写入 `sessionStorage`。
2. 下次 `start()` 读取该标记；满足以下全部条件才计为刷新：
   - 标记存在；
   - `now - leftAt ≤ 15s`（`REFRESH_DETECTION_WINDOW_MS`）；
   - 页面名一致（标记未带名称时不做限制）。
3. 命中后 `refreshAt = 加载时刻`、`refreshCount = 上次 + 1`，随首个 `page` 事件上报，随后清除标记。
4. 路由切换只切分页面会话（`persist = false`），不写标记，避免把站内跳转误判成刷新。

## 4. 错误分类与上报

```mermaid
flowchart TD
  A["运行期异常"] --> B{"来源"}
  B -->|"window.error 且存在 error / message"| C["js-error"]
  B -->|"window.error 但无 error / message"| D["resource-error<br/>资源加载失败"]
  B -->|"unhandledrejection"| E["js-error<br/>Promise 未处理"]
  B -->|"Vue config.errorHandler"| F["js-error<br/>附带组件 info"]
  C --> G["describeError + sanitizeText"]
  D --> G
  E --> G
  F --> G
  G --> H["error.name / error.message<br/>长度裁剪 · 敏感片段替换"]
  H --> H2["errorId = hash(category · name · 归一化 message)"]
  H2 --> H3{"本会话已上报过该 errorId？"}
  H3 -->|"是"| H4["丢弃，不重复上报"]
  H3 -->|"否"| I["入队并立即上报"]
  I --> J{"monitor-api 校验"}
  J -->|"通过"| K["写入 events.jsonl"]
  J -->|"敏感字段 / 超限"| L["400 拒绝，不落盘"]
```

| 分类                     | 触发点                                                   | 必带字段                                        |
| ------------------------ | -------------------------------------------------------- | ----------------------------------------------- |
| `js-error`               | `window.error`、`unhandledrejection`、Vue `errorHandler` | `error.name`、`error.message`、`errorId`        |
| `resource-error`         | `window.error` 捕获阶段且无错误对象                      | `error.name = ResourceError`、`errorId`         |
| `api`（需 `captureApi`） | fetch / XHR 完成或失败                                   | `method`、`durationMs`、`statusCode`、`success` |
| `performance`            | navigation timing                                        | `metric.name`、`metric.value`、`metric.unit`    |
| `page` / `route`         | 生命周期与路由                                           | `page.name`、`page.enteredAt` 等                |
| `custom`                 | 业务手动 `track()`                                       | `custom.name`、`custom.properties`              |

### 4.1 错误唯一 ID

`errorId = hashSignals(seed, category, error.name, normalize(message))`，输出 16 位十六进制：

- 归一化会抹掉 UUID、24 位以上长标识与 4 位以上数字，避免同一错误因参数不同被拆成多条；
- 客户端用它做会话级去重，服务端用同一字段聚合相同错误（`events.jsonl` 中的 `errorId` 可直接分组）；
- ID 不包含时间、页面路径与用户信息，因此同一错误跨页面仍会稳定复用。

### 4.2 会话级去重

```mermaid
sequenceDiagram
  autonumber
  participant SDK
  participant Store as sessionStorage<br/>monitor:error-seen
  participant API as monitor-api

  SDK->>Store: 读取本会话已上报的 errorId
  SDK->>SDK: 计算 errorId
  alt 已存在
    SDK->>SDK: 丢弃（同一会话重复错误无意义）
  else 不存在
    SDK->>Store: 追加 errorId（上限 200 条）
    SDK->>API: 立即上报（含 errorId）
  end
```

- 会话以 `sessionStorage` 为界：同标签页会话内只报一次，关闭标签页后的新会话会重新上报；
- 存储不可用（隐私模式）时退化为内存 Set，至少保证当前页面不重复；
- 容量上限 200 条，超出后淘汰最早的 ID，避免存储无限增长。

## 5. 数据模型

`MonitorEvent`（SDK 与 API 结构一致，API 另有服务端补充字段 `receivedAt`，查询时不返回）：

| 字段                                                   | 类型                         | 说明                                                                                |
| ------------------------------------------------------ | ---------------------------- | ----------------------------------------------------------------------------------- |
| `id`                                                   | string                       | 事件 ID（UUID，降级为时间戳随机串）                                                 |
| `category`                                             | enum                         | `page` / `route` / `performance` / `js-error` / `resource-error` / `api` / `custom` |
| `app`                                                  | string                       | 应用名，来自 `appName`                                                              |
| `appId`                                                | string?                      | 应用标识，来自 `appId`，用于多应用区分                                              |
| `environment`                                          | string                       | 运行环境                                                                            |
| `timestamp`                                            | ISO string                   | 事件时间                                                                            |
| `errorId`                                              | string?                      | 错误唯一 ID（16 位十六进制）：客户端会话去重、服务端聚合相同错误                    |
| `device.fingerprint`                                   | string                       | 浏览器指纹：16 位十六进制散列，由稳定信号单向派生，不含 IP/Cookie/账号              |
| `device.userAgent` / `platform` / `language`           | string?                      | 设备画像文本字段，已裁剪长度并脱敏邮箱与长 ID                                       |
| `device.timezone` / `screen` / `viewport`              | string?                      | 时区、屏幕分辨率（如 `1920x1080`）与视口尺寸（如 `1280x720`）                       |
| `device.devicePixelRatio` / `colorDepth`               | number?                      | 像素比与色深，超出合法区间时不采集                                                  |
| `device.hardwareConcurrency` / `touch`                 | number? / boolean            | 逻辑核心数与是否触屏                                                                |
| `page.title` / `path` / `routeName` / `referrerOrigin` | string?                      | 页面信息，路径已脱敏                                                                |
| `page.name`                                            | string?                      | 归一化页面名称：路由名 > 标题 > 路径                                                |
| `page.enteredAt`                                       | ISO string?                  | 进入页面时间                                                                        |
| `page.leftAt`                                          | ISO string?                  | 离开页面时间                                                                        |
| `page.refreshAt`                                       | ISO string?                  | 刷新时间                                                                            |
| `page.refreshCount`                                    | number?                      | 同一页面连续刷新次数                                                                |
| `durationMs`                                           | number?                      | 页面停留时长 / 接口耗时                                                             |
| `statusCode` / `success` / `method`                    | number? / boolean? / string? | 接口维度                                                                            |
| `metric.name` / `value` / `unit`                       | string / number / string?    | 性能指标                                                                            |
| `error.name` / `message`                               | string / string?             | 错误信息（已裁剪）                                                                  |
| `custom.name` / `properties`                           | string / object?             | 自定义事件，仅基础类型                                                              |

## 6. 可配置项

`initialize()` 参数（`MonitorOptions`）：

| 配置                 | 默认值           | 说明                                             |
| -------------------- | ---------------- | ------------------------------------------------ |
| `baseUrl`            | 必填             | 监控服务地址，SDK 请求 `<baseUrl>/api/v1/events` |
| `appName`            | 必填             | 应用名，落到 `app` 字段                          |
| `appId`              | 空               | 应用标识，落到 `appId` 字段                      |
| `environment`        | 必填             | 运行环境                                         |
| `enabled`            | `true`           | 关闭后不采集不上报                               |
| `sampleRate`         | `1`              | 采样率 0~1                                       |
| `reportIntervalMs`   | `10000`          | 批量上报间隔，上限 300000                        |
| `batchSize`          | `20`             | 单批事件数，上限 500                             |
| `maxQueueSize`       | `500`            | 本地队列上限，超限丢最旧                         |
| `capturePerformance` | `true`           | 首屏性能采集                                     |
| `captureErrors`      | `true`           | 浏览器错误采集                                   |
| `captureDevice`      | `true`           | 浏览器指纹与设备画像采集                         |
| `captureApi`         | `false`          | fetch / XHR 耗时采集                             |
| `apiBatchSize`       | `10`             | API 数据本地暂存阈值，攒够即 flush               |
| `sendBeacon`         | 浏览器实现       | 可注入自定义 sendBeacon，返回 false 时降级 XHR   |
| `router` / `vueApp`  | 空               | 结构兼容的路由与 Vue 应用适配器                  |
| `sessionStorage`     | `sessionStorage` | 刷新判定标记存储，可注入                         |

服务端环境变量：`MONITOR_PORT`、`MONITOR_HOST`、`MONITOR_CORS_ORIGINS`、`MONITOR_DATA_DIR`、
`MONITOR_LOG_DIR`、`MONITOR_DATA_RETENTION_DAYS`、`MONITOR_LOG_RETENTION_DAYS`、
`MONITOR_LOG_LEVEL`、`MONITOR_LOG_MAX_FILE_BYTES`、`MONITOR_MAX_REQUEST_BYTES`、
`MONITOR_MAX_DAILY_DATA_BYTES`、`MONITOR_RATE_WINDOW_MS`、`MONITOR_RATE_MAX_REQUESTS`、
`MONITOR_QUERY_TOKEN`（≥32 字符，必填）。

大屏环境变量：`VITE_MONITOR_API_BASE_URL`、`VITE_MONITOR_QUERY_TOKEN`、`VITE_MONITOR_APP`。

## 7. 接入示例

```ts
import { initialize } from '@3d-studio/monitor-sdk'

const monitor = initialize({
  baseUrl: 'http://127.0.0.1:4010',
  appName: 'studio-web',
  appId: 'studio-web-prod',
  environment: import.meta.env.MODE,
  sampleRate: 1,
  reportIntervalMs: 10_000,
  batchSize: 20,
  capturePerformance: true,
  captureErrors: true,
  captureApi: false,
  router,
  vueApp: app,
})
```

## 8. 运行顺序

```bash
pnpm install
pnpm --filter @3d-studio/monitor-api dev     # 采集服务：127.0.0.1:4010
pnpm --filter @3d-studio/monitor-dashboard dev  # 大屏：127.0.0.1:5174
```

大屏必须先配置 `VITE_MONITOR_API_BASE_URL` 与 `VITE_MONITOR_QUERY_TOKEN`，
否则只显示配置引导页，不渲染任何演示数据。

## 9. 隐私与可靠性

- 路径去掉查询串与 hash，用户 / 项目等资源 ID 统一替换为 `[id]`。
- 错误信息、自定义属性中的 token、邮箱、长 ID、`Bearer` 凭证会被替换。
- 浏览器指纹只由 UA、平台、语言、时区、屏幕、像素比、色深、核心数与触屏这几个**低敏感度稳定信号**做
  FNV-1a 单向散列（16 位十六进制），不采集 Canvas / WebGL / 字体 / 音频等可跨站关联的强指纹，
  也不包含 IP、Cookie、账号与请求内容；可通过 `captureDevice: false` 关闭。
- 设备画像只在 SDK 初始化时采集一次，视口尺寸不参与散列，避免窗口变化导致指纹抖动。
- 服务端再用 zod 严格模式 + 敏感键黑名单二次拦截，命中即 400，不落盘。
- 队列有界，网络失败时回填队列；超出上限丢弃最旧事件并计数。
- 所有采集器都包在 `safely()` 中，监控自身异常不会进入业务代码。
- 日志只写方法、路由模板、状态码、耗时与设备指纹散列，不写查询串、请求体、Cookie 与令牌。
