# 监控系统架构与开发文档

> 范围：`packages/monitor-sdk`、`packages/monitor-node`、`apps/backend/monitor-api`、`apps/frontend/monitor-dashboard`
> 状态：M1–M4 已落地；source map 反解与阈值告警仍待后续里程碑
> 规范基准：`.trae/rules`（code-placement + frontend-business-rules）

## 1. 文档目的

本文件给出监控子系统的目标架构与分阶段开发计划，作为后续编码前的评审基线。核心目标：

1. 明确三个项目各自的边界、职责与数据流。
2. 参考业界前端监控方案，补齐当前能力的缺口，避免凭感觉堆功能。
3. 给出可落地的接口契约、存储设计与演进里程碑。

## 2. 系统概览

| 项目                | 技术栈                 | 定位                                                                 |
| ------------------- | ---------------------- | -------------------------------------------------------------------- |
| `monitor-sdk`       | TypeScript（浏览器）   | 嵌入业务前端的采集 SDK，负责采集、标准化、采样、去重、隐私脱敏与上报 |
| `monitor-api`       | Express + TypeScript   | 遥测数据的唯一入口：接收上报、校验、按日落盘、提供只读查询           |
| `monitor-dashboard` | React + antd + ECharts | 面向研发的监控大屏：配置查询、聚合派生、图表与表格展示               |

三者构成一条单向数据链：**采集 → 上报 → 存储 → 查询 → 展示**。

```mermaid
flowchart LR
    SDK[monitor-sdk<br/>采集/采样/去重/上报] -->|POST /events| API[monitor-api<br/>校验/落盘/查询]
    API -->|GET /events| DASH[monitor-dashboard<br/>聚合/可视化]
    API --> STORE[(JSONL 按日存储)]
    STORE --> API
```

## 3. 现状架构（已实现）

### 3.1 monitor-sdk（采集层）

内核 `MonitorKernel` 作为编排中心，插件负责接入浏览器事件，采集器负责具体行为监听。

| 模块                                             | 职责                                               |
| ------------------------------------------------ | -------------------------------------------------- |
| `BrowserMonitor`                                 | 对外入口，按配置挂载默认插件                       |
| `MonitorKernel`                                  | 配置、页面会话、错误去重、事件队列、传输、设备画像 |
| `plugins/`                                       | 页面、Vue 错误、浏览器错误、性能、API 采集         |
| `collectors/`                                    | 错误、生命周期、网络、性能、路由、可见性           |
| `event-factory`                                  | 业务入参 → 可上报 `MonitorEvent` 的清洗与格式化    |
| `event-queue`                                    | 采样、批量、失败回填、丢弃最旧                     |
| `transport`                                      | `sendBeacon` → `XMLHttpRequest` → `fetch` 三级降级 |
| `page-session` / `dedupe` / `privacy` / `device` | 会话、错误去重、隐私脱敏、设备画像                 |

### 3.2 monitor-api（服务层）

| 模块            | 职责                                                                                   |
| --------------- | -------------------------------------------------------------------------------------- |
| `app`           | 装配中间件、路由与全局错误处理                                                         |
| `middleware/`   | request-context（requestId）、access-log、cors、rate-limit、bearer-auth、error-handler |
| `routes/events` | `POST /events`（免凭证上报）、`GET /events`（Bearer 查询）                             |
| `schemas/`      | zod 写入/查询校验                                                                      |
| `storage`       | 按 UTC 日期写 `events.jsonl`，按日期范围 + category/app 过滤分页，过期清理             |

### 3.3 monitor-dashboard（展示层）

| 模块                      | 职责                                                  |
| ------------------------- | ----------------------------------------------------- |
| `use-dashboard`           | 根状态：配置、日期范围、应用过滤、自动刷新            |
| `use-monitor-data`        | 触发查询并聚合为 `snapshot`                           |
| `monitor-client`          | `/api/v1/events` 客户端，Bearer 鉴权，按分类并行查询  |
| `aggregate`               | `summarize` / `buildSnapshot`，派生趋势、分布、排行等 |
| `use-chart-options`       | 生成各图表的 ECharts option                           |
| `charts/` + 指标卡 + 表格 | 趋势、分类、错误类型、停留时长、会话表、错误表        |

## 4. 业界参考架构

| 方案          | 借鉴点                                                                     | 与本项目的对应                                             |
| ------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Sentry        | 错误分组（fingerprint/`errorId`）、source map 反解、release 关联、事件采样 | `dedupe` 已做 `errorId`，缺 source map 反解与 release 关联 |
| Datadog RUM   | 会话（session）、用户路径、会话重放、funnel                                | `page-session` 已做会话，缺用户路径与重放                  |
| OpenTelemetry | Trace / Metric / Log 统一、W3C Trace Context、跨服务关联                   | 缺 traceId 关联与跨服务链路                                |
| Web Vitals    | 标准性能指标 LCP / INP / CLS                                               | 性能插件已采集耗时，可对齐标准命名                         |

核心结论：当前系统已经搭起了「采集 → 存储 → 查询 → 展示」的正确骨架，隐私边界（不强指纹、UA 脱敏）也符合最佳实践。后续演进应优先补齐**可观测性语义**（trace 关联、错误分组、source map、采样策略）和**查询聚合能力**，而不是增加零散事件类型。

## 5. 目标架构设计

保持现有三层不变，按「事件采集 + 遥测语义」两条主线增强：

### 5.1 采集层增强（monitor-sdk）

1. **页面上下文上报**：所有事件统一注入当前页 `title` 与完整 `url`（含 `?` 参数与 `#hash`，已知敏感值如 token/email/uuid 脱敏）；`path` 保持脱敏路径用于聚合分组。
2. **链路上下文统一**：为每个事件注入 `traceId`（页面级）与 `sessionId`（会话级），支持跨事件、跨请求关联。
3. **错误分组增强**：`errorId` 由「错误类型 + 消息 + 堆栈首帧」派生，替代当前单字段哈希，便于错误聚合。
4. **采样策略**：支持全局采样率 + 错误类事件全量、性能类事件采样，减少噪声与存储。
5. **Source Map 反解**：上报携带 `release` / `version`，服务端消费 source map 反解压缩堆栈（留待后端能力）。
6. **React 框架支持**：新增 React 错误边界与 react-router 路由适配，注入式接入，SDK 保持零框架依赖（与现有 Vue 适配器一致）。

### 5.2 服务层增强（monitor-api）

1. **聚合查询接口**：新增按 category/errorType/time 分桶的聚合端点，把聚合计算下沉到服务端，降低大屏前端负载。
2. **写入可靠性**：保持 JSONL 追加写入 + 按日分文件，补充按大小/日期的轮转与保留策略。
3. **限流细化**：上报侧限流按「IP + app」维度，查询侧保持 Bearer 鉴权与速率限制。

### 5.3 展示层增强（monitor-dashboard）

1. **事件明细下钻**：从聚合指标下钻到错误堆栈、会话列表、API 慢请求排行。
2. **多维分布**：浏览器、设备、页面、错误类型分布。
3. **数据对比**：支持自定义两段时间对比（如环比）。
4. **告警**：阈值告警与通知（后续里程碑）。
5. **自监控**：大屏自身接入 monitor-sdk（React 版），上报自身页面/错误/性能，形成自监控闭环。
6. **前后端错误分页**：头部菜单切换「前端错误 / 后端错误」两个页面，按事件 `source` 维度区分。
7. **错误详情与高亮**：查看报错信息（message + stack），错误堆栈做语法高亮展示。

### 5.4 后端监控 SDK（新增 `packages/monitor-node`）

- **定位**：嵌入 `apps/backend/api`、`apps/backend/auth` 等业务后端，采集服务端问题，上报 `monitor-api`。
- **采集项**：`uncaughtException`、`unhandledRejection`、Express 错误中间件（含 stack）、HTTP 请求耗时/状态码、慢请求、内存/CPU 指标；事件统一标记 `source: 'backend'`。
- **形态**：独立包，复用 `monitor-api` 事件 schema 与 `packages/shared` 契约；与浏览器 SDK 采集器完全不同，不混入同一包。

## 6. 接口契约

### 6.1 事件模型（核心字段）

```
MonitorEvent {
  id: string            // 事件唯一 ID
  category: EventCategory  // page | error | api | performance | custom
  source: 'frontend' | 'backend'  // 事件来源：前端浏览器 SDK / 后端 Node SDK
  app: string           // 应用标识
  environment: string   // 环境
  timestamp: string     // ISO 时间
  sessionId: string     // 会话（增强项）
  traceId?: string      // 链路（增强项）
  errorId?: string      // 错误分组
  device?: Device       // 脱敏设备画像
  page?: string         // 页面路径
  durationMs?: number   // 耗时
  statusCode?: number   // 状态码
  metric?: Metric       // 性能指标
  error?: ErrorInfo     // 错误信息（含 message 与 stack，供高亮展示）
}
```

### 6.2 端点

| 方法 | 路径             | 鉴权         | 说明                                          |
| ---- | ---------------- | ------------ | --------------------------------------------- |
| POST | `/api/v1/events` | 无（仅限流） | 批量上报                                      |
| GET  | `/api/v1/events` | Bearer token | 只读查询（from/to/category/source/app/limit） |
| GET  | `/api/v1/health` | 无           | 健康检查                                      |

查询参数遵循 `packages/shared` 的 `EventQuery` 契约，前端与后端共同引用。

## 7. 存储设计

- 介质：`node:sqlite` 或按日 `events.jsonl`（当前实现），二者保留其一，统一在 `storage` 模块内封装，不向上层泄漏实现。
- 分片：按「应用 + 日期」分文件/分表，支持按日过期清理。
- 保留：默认保留 N 天（由 `config.ts` 环境变量控制）。
- 索引：查询主路径为「时间范围 + category + app」，需在此三列上建立索引。

## 8. 关键设计决策

| 决策点        | 结论                                                                  | 依据                               |
| ------------- | --------------------------------------------------------------------- | ---------------------------------- |
| 隐私边界      | 不采集 Canvas/WebGL/字体/音频强指纹，UA 脱敏，视口不参与散列          | 隐私合规 + 避免指纹抖动            |
| 会话模型      | 页面级 `sessionId`，跨页面会话用生命周期事件关联                      | Datadog RUM 会话实践               |
| 错误去重      | `errorId` 按错误特征派生，去重后聚合                                  | Sentry fingerprint                 |
| 传输          | `sendBeacon` 优先，`keepalive` 兜底，页面卸载立即 flush               | 保证关闭页面不丢事件               |
| 隔离性        | 监控与业务完全隔离：独立存储、独立配置、独立日志目录                  | 项目硬约束                         |
| 完整 URL 上报 | 上报完整 `url`（含 query/hash），但已知敏感值（token/email/uuid）脱敏 | 用户明确要求完整链接，兼顾隐私底线 |

## 9. 演进里程碑

| 阶段 | 内容                                                                                                                  | 交付           | 状态                                |
| ---- | --------------------------------------------------------------------------------------------------------------------- | -------------- | ----------------------------------- |
| M1   | 页面上下文（title/完整 url）+ `traceId`/`sessionId` 注入 + 错误分组增强 + React 框架支持 + 采样豁免错误事件           | SDK 事件上下文 | 已完成                              |
| M2   | 服务端聚合接口 + 存储按日轮转/保留策略 + 上报按 IP 限流                                                               | 聚合 API       | 已完成                              |
| M3   | 前后端错误分页（头部菜单）、错误详情高亮、多维分布（浏览器/设备/页面/错误类型）、慢接口排行、环比对比、大屏自监控接入 | Dashboard 交互 | 已完成                              |
| M4   | 后端 Node SDK（嵌入 apps/backend/api）+ 慢请求与进程指标                                                              | 生产化能力     | 已完成（source map 反解与告警待补） |

## 10. 工程规范

- 类型就近：`interface`/`type` 放所属模块 `type.ts` / `types/`。
- 常量就近：放所属模块 `constant.ts` / `constants.ts`，禁止散落魔法值。
- 组件零业务逻辑：React 组件只保留 JSX 与编排，逻辑收敛到 `hooks/`。
- API 契约唯一来源：`packages/shared`，前后端共同引用。
- 后端分层：Routes / Controllers / Services / Repositories，Repositories 集中持久化。
- 提交前通过 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`。
