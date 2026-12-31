# 开发网关（Node.js + Express）

一个本地开发用的反向代理：把认证服务、业务 API、监控 API 以及两个 Vite
开发服务器收敛到同一个源（origin）之下。它用一张可测试的路由表，替代手工维护的多源
CORS 配置。

**文档状态**：设计规格，目标服务尚未实现。本文中的契约以仓库现有代码为准：共享常量与响应外壳来自
`packages/shared`（`API_PREFIX`、`AUTH_*` 常量、`ApiResponse` / `ApiErrorBody`），上游挂载
路径取自各服务 `src/app.ts`，日志与超时约定取自 `apps/backend/api` 与 `docs/operations.md`。
实现与本文出现偏差时，先修正本文与共享契约，再改代码。

## 问题背景

本地开发当前使用五个独立的源：

| 进程                                          | 默认源                  |
| --------------------------------------------- | ----------------------- |
| 3D 建模工作区（`apps/frontend/web`）          | `http://localhost:5173` |
| 监控大屏（`apps/frontend/monitor-dashboard`） | `http://localhost:5174` |
| 认证服务（`apps/backend/auth`）               | `http://localhost:4020` |
| 业务 API（`apps/backend/api`）                | `http://localhost:4000` |
| 监控 API（`apps/backend/monitor-api`）        | `http://127.0.0.1:4010` |

由此产生三个问题：

1. **浏览器来源白名单分散在各服务。** 每个服务各自维护 CORS 白名单
   （`CORS_ORIGINS`、`CORS_ORIGIN`、`MONITOR_CORS_ORIGINS`），每新增一个浏览器源就要在三处同步
   修改。
2. **主机名一致性要求是隐式的。** Refresh Cookie 按主机和路径隔离（名称 `3d_studio_rt`，
   `Path=/api/v1/auth`）。对 `SameSite=Lax` 而言，`localhost` 与 `127.0.0.1` 属于不同站点；
   在页面、认证服务与各 API 之间混用两者会静默丢失凭证。
3. **缺少统一的 API 入口。** 两个前端和临时脚本各自需要配置三个基础地址，路由规则也没有一处
   集中可见、可改的地方。前端虽已用 `VITE_*` 管理各自的基础地址，但跨源白名单仍由三个服务分别
   维护。

`deploy/` 下的 nginx 配置只是静态托管示例，并不参与本地开发链路。

## 目标与非目标

目标：

- 提供一个本地统一源（默认 `http://localhost:8080`），把浏览器、监控大屏、脚本与 SDK
  的流量路由到上述五个进程。
- 以唯一一张有序路由表作为路由规则的唯一来源。
- 保持 HTTP 语义透明：不解析请求体、不处理 CORS、不做认证、不重试；除文档中明确列出的监控大屏
  前缀外，不改写路径。
- 仅绑定回环地址；结构化日志遵循与其他服务一致的脱敏规则；使用桩上游（stub upstream）做本地
  集成测试。

非目标：

- 生产反向代理、TLS 终止或暴露到公网。
- 认证、鉴权、会话处理或限流。Access Token、Refresh Cookie、Origin 守卫与限流仍由各服务
  自己负责。
- 掩盖故障的健康聚合：网关只报告上游可达性，绝不用兜底响应代替真实上游。
- 服务发现、负载均衡、熔断、缓存或压缩。

## 模块位置与目录结构

网关是一个新的后端应用 `apps/backend/dev-gateway`（包名
`@3d-studio/dev-gateway`），使用 Express 5、TypeScript、`pino` 写日志、`zod`
校验配置，约定与 `apps/backend/api` 保持一致。

```text
apps/backend/dev-gateway/
  package.json
  tsconfig.json
  tsconfig.build.json
  vitest.config.ts
  .env.example
  src/
    server.ts                     进程入口：加载 .env、监听、信号处理、优雅关闭
    app.ts                        createApp(dependencies)：Express 应用 + HTTP 服务器
    logger.ts                     pino 多路输出（终端 + 文件）
    config/gateway-config.ts      环境变量解析与校验（zod）
    routes/proxy-routes.ts        有序路由表
    routes/health-route.ts        /healthz 与 /healthz/upstreams
    routes/index.ts               路由装配
    middleware/request-context.ts 请求 ID 分配与传递
    middleware/request-logger.ts  响应结束时写访问日志
    middleware/error-handler.ts   网关自身产生的 JSON 错误
    common/constant.ts            默认值、请求头名称、日志类型、错误文案
    common/daily-log-stream.ts    按类型与 UTC 日期分文件、轮转与过期清理
    types/index.ts                配置、路由条目、依赖注入接口
    types/logging.ts              DailyLogStream 选项与日志类型
  test/
    helpers/stub-upstream.ts      临时端口桩上游与网关启动辅助
    routing.test.ts
    headers.test.ts
    errors.test.ts
    health.test.ts
    websocket.test.ts
```

需要遵守的仓库规范：常量放在 `common/constant.ts`，接口放在 `types/`，测试只放在 `test/`
（允许 `test/helpers/`），路由定义除装配外不含业务逻辑。`createApp` 以上游 URL 和 logger
作为依赖入参，便于测试注入临时端口上的桩服务与静默日志器。

依赖选择：Express 负责请求生命周期（路由匹配、中间件、访问日志、错误格式化）；转发与 WebSocket
升级由 `http-proxy-middleware` 处理，当前主版本为 4.x。该库与 Express 5 的挂载、超时与
`upgrade` 语义先在 `routing.test.ts`、`websocket.test.ts` 中验证；若接口不满足契约，退回直接
使用其底层的 `http-proxy`，本文契约不变。

## 路由

路由只声明一次，按顺序匹配，先命中者生效。匹配以完整的路径段为单位，不做宽松的字符串前缀匹配。

| 顺序 | 匹配规则                                | 上游                           | 上游收到的路径       | 用途                                             |
| ---- | --------------------------------------- | ------------------------------ | -------------------- | ------------------------------------------------ |
| 1    | `GET /healthz`                          | 网关自身                       | —                    | 网关进程存活检查                                 |
| 2    | `GET /healthz/upstreams`                | 网关自身                       | —                    | 逐个探测上游可达性                               |
| 3    | `/api/v1/auth` 及 `/api/v1/auth/**`     | `AUTH_SERVICE_URL` (4020)      | 不变                 | 注册、登录、刷新、登出、me、JWKS                 |
| 4    | `/api/v1/events`（所有方法）            | `MONITOR_SERVICE_URL` (4010)   | 不变                 | 遥测上报（POST）与查询（GET）                    |
| 5    | `/api/v1/aggregate`                     | `MONITOR_SERVICE_URL` (4010)   | 不变                 | 监控大屏聚合查询                                 |
| 6    | `/api/v1/**`                            | `API_SERVICE_URL` (4000)       | 不变                 | 项目、资源、生成任务、业务 OpenAPI、业务健康检查 |
| 7    | `/monitor` 及 `/monitor/**`（仅模式 B） | `MONITOR_DASHBOARD_URL` (5174) | 去掉 `/monitor` 前缀 | 监控大屏页面、静态资源、HMR WebSocket            |
| 8    | `/**`（仅模式 B）                       | `WEB_DEV_SERVER_URL` (5173)    | 不变                 | 建模工作区页面、静态资源、HMR WebSocket          |

具体请求示例：

| 客户端请求                                                           | 命中行 | 上游实际收到                                                   |
| -------------------------------------------------------------------- | ------ | -------------------------------------------------------------- |
| `POST http://localhost:8080/api/v1/auth/login`                       | 3      | `POST http://127.0.0.1:4020/api/v1/auth/login`                 |
| `GET http://localhost:8080/api/v1/auth/.well-known/jwks.json`        | 3      | `GET http://127.0.0.1:4020/api/v1/auth/.well-known/jwks.json`  |
| `GET http://localhost:8080/api/v1/projects?limit=20&offset=0`        | 6      | `GET http://127.0.0.1:4000/api/v1/projects?limit=20&offset=0`  |
| `POST http://localhost:8080/api/v1/events`                           | 4      | `POST http://127.0.0.1:4010/api/v1/events`                     |
| `GET http://localhost:8080/api/v1/aggregate?from=...`                | 5      | `GET http://127.0.0.1:4010/api/v1/aggregate?from=...`          |
| `GET http://localhost:8080/api/v1/health`                            | 6      | `GET http://127.0.0.1:4000/api/v1/health`                      |
| `GET http://localhost:8080/monitor/assets/js/index-abc.js`（模式 B） | 7      | `GET http://127.0.0.1:5174/assets/js/index-abc.js`             |
| `GET http://localhost:8080/projects/42`（模式 B）                    | 8      | `GET http://127.0.0.1:5173/projects/42`（由 Vite 做 SPA 回退） |

规则：

- `/api/v1/auth` 与 `/api/v1/events` 按路径段边界匹配：`/api/v1/authorize`、
  `/api/v1/events-retention` 不会命中第 3、4 行，而是落入第 6 行。
- 监控子路径优先于业务 catch-all，因为 `apps/backend/monitor-api` 提供
  `/api/v1/events` 与 `/api/v1/aggregate`，而 `/api/v1` 下的其余路径归业务 API 所有。
- `/api/v1/health` 与 `/api/v1/openapi.json` 按第 6 行归属业务 API。认证服务的健康检查在根路径
  `/health`，其 OpenAPI 同样挂在 `/api/v1/openapi.json`，经网关时由业务 API 响应；认证服务与
  监控 API 的 OpenAPI 文档仍可直接访问各自端口，是否增加网关别名留到确有消费方时再定。
- 前缀改写只作用于第 7 行：`/monitor` 与 `/monitor/` 都改写为 `/`，`/monitor/<x>` 改写为
  `/<x>`，其余路由一律保留原始路径与查询串。
- 所有方法都原样转给命中的上游，**包括 `OPTIONS` 预检**。网关不自行应答预检：跨源调用时预检必须
  到达上游 CORS 中间件才能拿到正确的允许头；模式 B 同源调用不产生预检。
- 方法级拒绝（405、404）由上游决定，不由网关决定。网关不跟随上游重定向，`Location` 原样返回。
- 模式 A（见下文）下第 7、8 行关闭：未命中的路径返回网关的 404 外壳。不存在隐式回落到业务 API
  或任何默认上游的行为。
- 上游 URL 缺失或格式非法时启动直接失败并给出明确错误；不自动探测端口，也不静默兜底。

### 请求处理时序

一次经网关的请求按下面的顺序处理。路由未命中、上游不可达与上游超时都由网关自行产生统一外壳，
不透传上游响应；健康检查与 WebSocket 升级不经过这条链路，分别见「健康检查」与「WebSocket 升级」。

```mermaid
sequenceDiagram
  participant C as 客户端（页面 / 脚本 / SDK）
  participant G as dev-gateway :8080
  participant U as 上游服务（认证 / 业务 API / 监控 API）

  C->>G: 请求（路径、Cookie、Origin）
  G->>G: 校验或生成 x-request-id
  G->>G: 匹配有序路由表
  alt 命中路由
    G->>U: 流式转发（改写 Host 与 X-Forwarded-*）
    alt 上游在超时内响应
      U-->>G: 响应（Set-Cookie、CORS 头原样）
      G-->>C: 原样返回（附 x-request-id）
      G->>G: 写访问日志（proxied）
    else 上游拒绝连接或提前重置
      G-->>C: 502 统一外壳（data.requestId）
      G->>G: 记 gateway.upstream.unavailable
    else 超过 GATEWAY_UPSTREAM_TIMEOUT_MS
      G-->>C: 504 统一外壳（data.requestId）
      G->>G: 记 gateway.upstream.timeout
    end
  else 未命中路由（模式 A 或 full 下未知路径）
    G-->>C: 404 统一外壳（接口不存在）
    G->>G: 记 gateway.route.notFound
  end
```

## 运行模式

|                         | 模式 A：仅 API 网关                           | 模式 B：单一源                                                       |
| ----------------------- | --------------------------------------------- | -------------------------------------------------------------------- |
| 网关负责的路径          | `/api/v1/**`、`/healthz*`                     | 另加 `/`（工作区）与 `/monitor/`（监控大屏）                         |
| 页面所在源              | Vite 开发服务器 5173 / 5174                   | 网关源 8080                                                          |
| 每次 API 调用的浏览器源 | 跨源（`5173/5174` 调 `8080`）                 | 同源                                                                 |
| 预检请求（`OPTIONS`）   | 浏览器发起，经网关转给对应上游 CORS 中间件    | 不产生                                                               |
| 服务 CORS 配置          | 不变                                          | 把 `http://localhost:8080` 加入认证服务、业务 API、监控 API 的白名单 |
| 前端环境变量            | `VITE_*` 基础地址指向 `http://localhost:8080` | 同左                                                                 |
| Vite 配置               | 无改动                                        | 监控大屏 `base: '/monitor/'`，两个开发服务器 `strictPort: true`      |

模式 A 是渐进步骤：只需改前端 `.env`。网关原样透传浏览器 `Origin`，因此现有白名单继续决定
CORS 结果。模式 B 是完整的本地拓扑：彻底消除跨源请求，但要求监控大屏挂在 `/monitor/` 基础上
构建，并依赖固定的 Vite 端口。

两种模式下前端环境变量都改为：

```dotenv
# apps/frontend/web/.env
VITE_API_BASE_URL=http://localhost:8080
VITE_AUTH_BASE_URL=http://localhost:8080
VITE_MONITOR_API_BASE_URL=http://localhost:8080

# apps/frontend/monitor-dashboard/.env
VITE_AUTH_BASE_URL=http://localhost:8080
VITE_MONITOR_API_BASE_URL=http://localhost:8080
```

注意 `VITE_*` 只填服务源地址，不带 `/api/v1`。前端的 `normalizeBaseUrl` 只剥离一层版本前缀，误填
成 `http://localhost:8080/api/v1` 虽会被纠正，但脚本或其他工具不会自动纠正。

页面、网关与服务一律使用主机名 `localhost`。对 `SameSite=Lax` 而言 `127.0.0.1` 属于另一站点，
会导致 Refresh Cookie 不被携带。监控 SDK 的 `VITE_MONITOR_API_BASE_URL` 同样改为网关源：SDK
以 `<baseUrl>/api/v1/events` 上报，命中网关第 4 行进入监控 API；`VITE_MONITOR_ENABLED` 默认
仍为 `false`。

两个 Vite 配置目前都允许端口顺延（`strictPort: false`）。模式 B 依赖固定的前端端口，因此两个开发
服务器都必须改为 `strictPort: true`；否则端口冲突会悄悄使配置的上游地址失效。监控大屏当前没有
前端路由库，`base: '/monitor/'` 只需保证构建与开发资源的引用前缀一致，无需路由 basename 调整。

### 登录与刷新在网关上的链路

```text
页面（localhost:5173，或模式 B 的 localhost:8080）
  │ POST /api/v1/auth/login
  │ Origin: <页面源>，x-3d-studio-client: 1
  ▼
dev-gateway :8080
  │ 命中第 3 行，路径、Origin、Cookie、自定义头原样转发
  ▼
认证服务 :4020
  │ 校验来源与限流，签发 Access Token 与 Refresh Cookie
  │ Set-Cookie: 3d_studio_rt=...; Path=/api/v1/auth; HttpOnly; SameSite=Lax
  ▼
浏览器按主机 localhost 保存 Cookie（与端口无关）
  │
  ▼
任意 localhost 页面 → :8080/api/v1/auth/refresh（自动携带 Cookie）→ 网关 → 认证服务
  │ Origin 守卫核对白名单与 x-3d-studio-client 头，轮换 Refresh Token
```

## 配置

环境变量在启动时读取一次、经 `zod` 校验后转成强类型配置对象。读取顺序与其他服务一致：先由
`process.loadEnvFile` 依次加载 cwd 下的 `.env.local`、`.env`（已存在于进程环境中的变量不被
覆盖），再做校验。下表为变量缺省时的默认值。

| 变量                          | 默认值                        | 说明                                                      |
| ----------------------------- | ----------------------------- | --------------------------------------------------------- |
| `NODE_ENV`                    | `development`                 | `development` 时终端日志走 pino-pretty，否则输出单行 JSON |
| `GATEWAY_HOST`                | `127.0.0.1`                   | 绑定地址，仅限回环地址                                    |
| `GATEWAY_PORT`                | `8080`                        | 监听端口                                                  |
| `GATEWAY_MODE`                | `api`                         | `api`（模式 A）或 `full`（模式 B）                        |
| `AUTH_SERVICE_URL`            | `http://127.0.0.1:4020`       | 认证服务基础地址                                          |
| `API_SERVICE_URL`             | `http://127.0.0.1:4000`       | 业务 API 基础地址                                         |
| `MONITOR_SERVICE_URL`         | `http://127.0.0.1:4010`       | 监控 API 基础地址                                         |
| `WEB_DEV_SERVER_URL`          | `http://127.0.0.1:5173`       | 工作区 Vite 服务器，仅 `full` 模式使用                    |
| `MONITOR_DASHBOARD_URL`       | `http://127.0.0.1:5174`       | 监控大屏 Vite 服务器，仅 `full` 模式使用                  |
| `GATEWAY_UPSTREAM_TIMEOUT_MS` | `30000`                       | 上游响应超时                                              |
| `GATEWAY_HEALTH_TIMEOUT_MS`   | `1000`                        | 单个上游探测超时                                          |
| `GATEWAY_LOG_DIR`             | `./logs`                      | 日志目录                                                  |
| `GATEWAY_LOG_LEVEL`           | `info`                        | pino 级别，`silent` 时关闭全部输出                        |
| `GATEWAY_LOG_TO_FILE`         | `true`（`test` 下为 `false`） | 是否同时写文件                                            |
| `GATEWAY_LOG_MAX_FILE_BYTES`  | `10485760`                    | 单个日志文件上限，沿用其他服务的 10 MiB 约定              |
| `GATEWAY_LOG_RETENTION_DAYS`  | `30`                          | 日志保留天数，沿用其他服务的约定                          |

校验规则：

- 所有 `*_URL` 必须是绝对的 `http://` 或 `https://` 地址，不带 query 与 fragment，末尾斜杠统一
  归一化去掉。
- `GATEWAY_MODE` 只接受 `api`、`full`；非法值启动失败，不做静默回退。
- `GATEWAY_UPSTREAM_TIMEOUT_MS` 必须大于业务 API 的 `REQUEST_TIMEOUT_MS`（默认 15 秒），
  避免网关超时抢先掩盖上游返回的错误响应；`GATEWAY_HEALTH_TIMEOUT_MS` 必须是正整数。
- 未识别的 `GATEWAY_*` 变量直接拒绝而不是忽略，让拼写错误在启动时暴露。其他前缀的环境变量不受
  影响（同一 shell 中还运行着其他服务）。
- 路径类配置（`GATEWAY_LOG_DIR`）相对 cwd 解析为绝对路径，与其他服务一致。

集成改动点：新变量加入 `turbo.json` 的 `globalEnv` 列表；根 `.env.example` 增加网关段落；新增
`apps/backend/dev-gateway/.env.example`；通过现有 `apps/backend/*` 匹配自动纳入 workspace。
`pnpm dev`（Turbo）会与其他常驻任务一起启动网关；网关启动后立即可服务，上游按请求惰性连接，
因此不要求固定的启动顺序。

### 启动与关闭

- 监听成功后记录 `gateway.server.started`，字段包含 host、port、mode 与各上游名称。
- 收到 `SIGINT` / `SIGTERM` 后停止接收新连接，等待在途请求结束；超过 10 秒仍有连接未结束时强制
  退出并记录 `gateway.shutdown.forced`。正常退出码为 0，强制退出为 1，与其他服务一致。
- HTTP 服务器设置 `keepAliveTimeout` 5 秒，`requestTimeout` 不短于
  `GATEWAY_UPSTREAM_TIMEOUT_MS`，避免长连接与大资源上传被网关提前切断。

单独启动：

```bash
pnpm --filter @3d-studio/dev-gateway dev
```

## 代理契约

### 请求头与响应头

| 请求头                                                                                                    | 行为                                                                                |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `Authorization`、`Cookie`、`Origin`、`x-3d-studio-client`                                                 | 双向逐字节透传，不改写、不记录                                                      |
| `x-request-id`                                                                                            | 缺失或不符合 `^[A-Za-z0-9_-]{8,64}$` 时由网关生成；转发给上游，并在网关响应头中返回 |
| `X-Forwarded-For`                                                                                         | 用直连对端地址覆盖，丢弃客户端自带的值                                              |
| `X-Forwarded-Proto`、`X-Forwarded-Host`                                                                   | 由网关按网关侧请求设置，丢弃客户端自带的值                                          |
| `Host`                                                                                                    | 改写为上游主机名（`changeOrigin`），原始主机保存在 `X-Forwarded-Host`               |
| `Set-Cookie`、`Location`、`ETag`、`Content-Range`                                                         | 原样透传，不改写 Cookie 的 Domain 或 Path                                           |
| 逐跳头（`Connection`、`Keep-Alive`、`Proxy-Connection`、`TE`、`Trailer`、`Transfer-Encoding`、`Upgrade`） | 不转发；仅 WebSocket 升级握手时放行 `Upgrade` 与 `Connection`                       |
| CORS 响应头                                                                                               | 既不添加也不删除，CORS 决策仍只由上游服务给出                                       |

由于 `Origin` 被保留，模式 A 下服务的 Origin 白名单以及刷新/登出的 Origin 守卫无需改动即可继续
生效。浏览器伪造的 `X-Forwarded-For` 不会影响服务，开发期各服务的 `TRUST_PROXY_HOPS` 保持
`0`：网关位于回环地址，限流按回环对端计数，对单开发者机器可以接受。只有在网关是该服务唯一网络
入口时，把 `TRUST_PROXY_HOPS` 提到 `1` 才成立。

### 请求体与响应体

网关不注册任何请求体解析中间件，也不缓冲载荷，而是流式转发请求体和响应体。因此不超过业务 API
自身上限的资源上传、监控 SDK 的 `sendBeacon` 载荷以及 OpenAPI 响应都与直连上游表现一致。体积
限制、Content-Type 校验与参数校验错误都由上游产生并原样透传，包括 `400` 与 `413`。网关不拦截
`Expect: 100-continue`，也不主动解压或重新压缩响应：客户端的 `Accept-Encoding` 直达上游，上游
选择的编码方式原样传回。

### 错误与超时

网关自身产生的错误沿用 `packages/shared` 的统一响应外壳 `ApiResponse` / `ApiErrorBody`
（`{ data, msg, code }`，`code` 为 HTTP 状态码），与业务 API、认证服务、监控 API 的非 2xx
响应结构一致：

```json
{
  "data": { "requestId": "6f1c2a9e-3b1f-4a54-9a6e-2f0d1c9b7e11" },
  "msg": "上游服务不可达",
  "code": 502
}
```

| 情况                                          | 状态码   | `msg`                  | 网关日志事件                   |
| --------------------------------------------- | -------- | ---------------------- | ------------------------------ |
| 无路由命中（模式 A）或 `full` 模式下未命中    | 404      | `接口不存在：GET /foo` | `gateway.route.notFound`       |
| 上游拒绝连接或在响应头之前重置连接            | 502      | `上游服务不可达`       | `gateway.upstream.unavailable` |
| 上游在 `GATEWAY_UPSTREAM_TIMEOUT_MS` 内未响应 | 504      | `上游服务响应超时`     | `gateway.upstream.timeout`     |
| 响应头已发出后发生套接字错误                  | 直接断连 | —                      | `gateway.upstream.aborted`     |

网关不引入额外的字符串错误码：与仓库现有契约一致，原因由 HTTP 状态码区分，细节由日志事件与
`requestId` 定位。`data.requestId` 与响应头 `x-request-id` 始终一致。

- 上游返回的 4xx/5xx（`401`、`403`、`404`、`413`、`429` 等）原样转发，网关不改写其响应体。
- 网关从不重试。业务端点包含非幂等的 `POST`，在开发代理上做透明重试会重复写入。
- 每次超时或不可达都以 `warn` 级别记录方法、路径、上游名称、`requestId` 与 Node 错误码；网关
  只决定自己产生的错误。

### WebSocket 升级（模式 B）

Vite HMR 套接字与页面走相同的路由行：`/monitor/` 下的升级归监控大屏上游（同样去掉 `/monitor`
前缀），其余升级请求归工作区上游。`/api/v1/**` 下的升级请求一律拒绝（直接销毁套接字，不写
HTTP 响应）而不转发，因为本仓库没有后端服务提供 WebSocket 端点。`upgrade` 处理器挂在
`createApp` 返回的 HTTP 服务器上，而不是 Express 应用上；模式 A 不注册任何升级处理。

## 健康检查

- `GET /healthz`：网关进程能处理请求时返回统一外壳，`code` 为 200，`data` 为
  `{ "status": "ok", "version": "0.1.0", "uptimeSeconds": 12 }`，不访问任何上游。
- `GET /healthz/upstreams`：用 `GATEWAY_HEALTH_TIMEOUT_MS` 并发探测所有已配置上游，路径取各
  服务自己的健康检查路径：

  | 上游               | 探测路径         | 期望            |
  | ------------------ | ---------------- | --------------- |
  | 认证服务           | `/health`        | 2xx             |
  | 业务 API           | `/api/v1/health` | 2xx             |
  | 监控 API           | `/api/v1/health` | 2xx             |
  | 工作区开发服务器   | `/`              | 2xx（200 HTML） |
  | 监控大屏开发服务器 | `/`（仅模式 B）  | 2xx（200 HTML） |

  所有探测均在超时内返回 2xx 时 `code` 为 200，否则为 503；响应体沿用 `data`/`msg`/`code`
  外壳，`data.upstreams` 为每个上游一条记录：

  ```json
  {
    "data": {
      "upstreams": [
        { "name": "auth", "reachable": true, "status": 200, "durationMs": 4 },
        { "name": "businessApi", "reachable": false, "status": null, "durationMs": 1001 }
      ]
    },
    "msg": "部分上游不可达",
    "code": 503
  }
  ```

  探测失败只如实上报，不会抛成 502，也不影响 `/healthz`。该端点面向开发者与脚本，响应不包含上游
  响应内容，不是负载均衡器的健康检查。

## 可观测性

- **请求 ID**：调用方未提供合法 ID 时生成 UUID，写入 `x-request-id` 头并传给上游，同时带回网关
  错误响应。认证服务与业务 API 复用合法的入站请求 ID，因此一个 ID 可把网关访问日志与它们的
  日志串起来。监控 API 目前总是自己新建 ID、不复用入站请求头；要与监控日志关联，需要后续修改
  `apps/backend/monitor-api`。
- **访问日志**：每个完成的请求一条结构化记录，字段为 `time`、`level`、`logType`、`requestId`、
  `method`、`path`（不含 query string）、`status`、`durationMs`、`upstream`（上游名称，未命中时
  为 `null`）、`outcome`（`proxied`、`timeout`、`unavailable`、`aborted`、`notFound`）。
  健康检查路径（`/healthz` 前缀）降为 `debug` 级别，避免轮询污染访问日志，规则与其他服务的健康
  检查一致。日志输出到 stdout，开启 `GATEWAY_LOG_TO_FILE` 时按 `logType`（`app`、`access`、
  `error`）写入 `GATEWAY_LOG_DIR/<type>/<type>-YYYY-MM-DD[.n].log`，单文件上限与保留天数按
  `GATEWAY_LOG_MAX_FILE_BYTES`、`GATEWAY_LOG_RETENTION_DAYS` 轮转和清理，与
  `docs/operations.md` 一致。
- **脱敏**：`authorization`、`cookie`、`set-cookie`、`proxy-authorization` 由 pino 配置脱敏。
  请求体与响应体永不记录，logger 也拿不到原始请求头对象；路径中的查询串不进入日志。
- **上游故障**：以 `warn` 级别记录方法、路径、上游名称、`requestId` 与 Node 错误码，不记录
  载荷；5xx 访问日志额外写入 `error` 类型日志，与其他服务一致。

## 测试与验收

测试夹具 `test/helpers/stub-upstream.ts` 用 `node:http` 在临时端口（`listen(0)`）启动桩上游，记录
收到的请求（方法、原始 URL、请求头、请求体字节数），并可切换为正常响应、固定状态码、挂起不响应、
立即断开四种模式；另提供 `startGateway(overrides)` 以静默日志器和缩短的超时（如 200 ms）构建网关。
测试通过 `supertest` 驱动，WebSocket 用例用原始 TCP 客户端连接 `createApp` 返回的服务器。

必须覆盖的用例：

1. 路由表每一行都到达预期上游；`/api/v1/events` 与 `/api/v1/aggregate` 不会到达业务 API；
   `/api/v1/authorize` 到达业务 API 而不是认证服务；查询串原样到达上游。
2. 模式 A 下未命中路径返回网关的 404 外壳；`GATEWAY_MODE` 非法值、格式错误的 `*_URL`、未知
   `GATEWAY_*` 变量都会使配置校验失败。
3. 带 `Path=/api/v1/auth` 的 `Set-Cookie` 双向保留；`Authorization`、`Origin`、
   `x-3d-studio-client` 原样到达；`OPTIONS` 预检请求被转发而非由网关应答。
4. 客户端自带的 `X-Forwarded-For`、`X-Forwarded-Host` 不会到达上游，网关设置的值会到达；
   `Host` 被改写为上游主机名。
5. 缺失的 `x-request-id` 被生成并回显；合法的入站 ID 被保留；非法的被替换。
6. 上游停止时返回 502 外壳，上游挂起时返回 504 外壳，两者都带匹配的 `requestId`，响应头中也有
   同一 ID；响应头提交后再出错不会导致进程崩溃，只记录 `aborted`。
7. 超过桩上游小上限的请求体由桩上游返回它自己的 413，证明请求体是流式转发而不是被网关截断。
8. 模式 B 下 `/monitor/assets/x.js` 到达大屏上游时路径为 `/assets/x.js`，`/api/v1/**` 的升级请求
   被拒绝；`/monitor/` 与 `/` 的升级请求分别到达两个前端桩。
9. 上游全部缺失时 `/healthz` 仍成功；停掉单个上游时 `/healthz/upstreams` 报出一条不可达并返回
   503，其余上游仍被独立探测。

对运行中的工作区做手工验收：

```text
1. pnpm dev                         网关监听 127.0.0.1:8080
2. 通过 http://localhost:8080 登录 -> Set-Cookie 的 Path=/api/v1/auth
3. 不带令牌 GET /api/v1/projects -> 401 由业务 API 产生
4. POST /api/v1/events -> 由监控 API 处理
5. 停掉业务 API 后 GET /api/v1/projects -> 502 统一外壳，msg 为「上游服务不可达」并带 requestId；
   日志事件为 gateway.upstream.unavailable；重启业务 API 后同一请求恢复成功，无需重启网关
6. 经网关上传 20 MB GLB 资源，进程内存保持平稳
7. 在网关日志中检索令牌、Cookie 与请求头值 -> 均不存在
```

## 常见问题排查

| 现象                                    | 可能原因                                                                                            | 处理                                                            |
| --------------------------------------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| 刷新或登出返回 403                      | 模式 B 未把 `http://localhost:8080` 加入认证服务 `CORS_ORIGINS`；或请求缺失 `x-3d-studio-client` 头 | 补齐白名单；确认请求由前端 `authClient` 发出                    |
| 登录成功但后续接口 401、请求不带 Cookie | 页面与请求混用了 `localhost` 和 `127.0.0.1`                                                         | 页面、网关、各服务地址统一写 `localhost`                        |
| 接口返回 502                            | 上游没启动，或 Vite 端口被占用顺延导致上游地址失效                                                  | 访问 `/healthz/upstreams` 定位；把 Vite 改为 `strictPort: true` |
| 接口返回 404 且 `msg` 为「接口不存在」  | 模式 A 下访问了页面路径，或请求了网关未代理的认证/监控 OpenAPI 路径                                 | 页面走 Vite 端口或切模式 B；OpenAPI 直连服务端口                |
| 请求路径出现 `/api/v1/api/v1`           | `VITE_*` 误带 `/api/v1` 前缀                                                                        | `VITE_*` 只填源地址                                             |
| 模式 B 页面打不开或资源 404             | 监控大屏未配置 `base: '/monitor/'`，或网关未开启模式 B                                              | 核对 `GATEWAY_MODE=full` 与大屏 Vite 配置                       |
| 页面加载了但 HMR 不生效                 | 升级请求没有到达对应 Vite 服务器                                                                    | 检查网关升级路由与浏览器控制台的 ws 地址                        |

## 备选方案对比

| 方案                                 | 取舍                                                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------ |
| 依赖各应用自己的 Vite `server.proxy` | 路由表要在两份 Vite 配置里重复；覆盖不了监控 SDK 的绝对基础地址与非浏览器脚本；WebSocket、下载行为因前端而异 |
| 本地直接使用现有 `deploy/nginx.conf` | 要求每台开发机安装 nginx，改配置要重载，且当前文件只做静态托管；保留为生产参考而非开发入口                   |
| 把代理挂进 `apps/backend/api`        | 让业务服务耦合无关服务，破坏其独立性，并把网关故障变成业务 API 故障                                          |
| 不引入网关，维持三个源               | 现状可用，但每新增一个源或服务都要改三处白名单，每个客户端仍要维护三个基础地址                               |

选择 Node + Express 的理由：它本来就是后端技术栈，与其他服务共用 Express 5、pino、zod 约定，
路由表无需外部基础设施即可做集成测试。

## 实施顺序

按可独立验收的切片推进，每步结束都应通过该包相关的 `lint`、`typecheck`、`test`（涉及前端配置时
另跑前端校验）：

| 阶段            | 内容                                                                                                     | 完成标志                                                           |
| --------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 0 脚手架与配置  | 新建 `apps/backend/dev-gateway`，配置解析与校验、常量、类型、日志器、`turbo.json` 与 `.env.example` 登记 | 配置校验测试通过；`pnpm install` 后 workspace 识别新包             |
| 1 模式 A 代理   | 路由表、转发、请求 ID、访问日志、错误处理、健康检查、模式 A 测试                                         | 第 1–7、9 类用例通过，可直接替代当前三端口直连                     |
| 2 模式 B 与前端 | `/monitor` 前缀、WebSocket 升级、大屏 `base` 与 `strictPort` 调整、白名单与前端 `.env` 同步              | 第 8 类用例通过；手工验收第 1–7 步全部通过                         |
| 3 收尾          | 手工验收、README 与本文同步、清理遗留偏差                                                                | 根 README 与 `docs/operations.md` 的服务清单、命令与错误示例已更新 |

## 限制与后续事项

- 网关仅用于本地开发：没有 TLS、认证与限流；除非显式修改 `GATEWAY_HOST`，否则拒绝非回环地址
  绑定；不得部署到共享或公网环境。
- 模式 B 依赖监控大屏挂在 `/monitor/` 下，这部分尚未实现，需与监控大屏的 `base` 配置、
  `strictPort` 调整一起单独变更。
- 认证服务与监控 API 的 OpenAPI 文档未通过网关暴露；如果工具链需要单一源再显式加路由。
- 请求 ID 尚未端到端透传到监控 API 日志，需要监控 API 接受合法的入站 `x-request-id`。
- 根 README 的「错误统一结构」示例仍是旧版 `{ "error": { ... } }` 写法，与 `packages/shared`
  的 `ApiErrorBody`（`data`/`msg`/`code`）及实际实现不一致；网关按后者实现，根 README 示例
  是否修订需人工确认后再改。
- 监控 API 与业务 API 的限流在网关之后按回环地址计数，多人共享同一台开发机时不会按真实来源区分。
- `http-proxy-middleware` 与 Express 5 的集成语义在阶段 1 验证，必要时按上文退回 `http-proxy`。
- 不做响应压缩、缓存或请求重放；对回环开发代理而言没有必要，反而会掩盖上游的真实行为。
