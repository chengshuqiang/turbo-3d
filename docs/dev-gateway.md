# 开发网关（Node.js + Express）

**一句话**：本地开发时起一个 `http://localhost:8080`，页面、静态资源、API 与 HMR 全部从它进出；它按一张固定顺序的路由表，把请求转发给认证服务、业务 API、监控 API 和两个 Vite 开发服务器，再把上游的响应原样带回。

**文档状态**：设计规格，目标服务 `apps/backend/dev-gateway` 尚未实现。全文只描述**一个方案**：本地单源入口（所有流量统一走 `http://localhost:8080`），不再拆分为多种运行模式。文中的契约以仓库现有代码为准：共享常量与响应外壳来自 `packages/shared`（`API_PREFIX`、`AUTH_*`、`ApiResponse` / `ApiErrorBody`），上游挂载路径取自各服务 `src/app.ts`，日志与超时约定取自 `apps/backend/api` 与 `docs/operations.md`。实现与本文出现偏差时，先修正本文与共享契约，再改代码。

怎么读这篇文档：

- 先看「为什么需要它」和「一个请求的完整旅程」，建立整体印象。
- 要动手实现或排查问题，再看「路由」「网关配置页面」「单源接入改动」「配置与启动」「代理契约」「健康检查」「可观测性」「测试与验收」「压测」。

## 为什么需要它

浏览器里，协议、主机、端口合起来叫一个**源（origin）**。不同源之间互相请求受 CORS 约束；Cookie 则按主机名隔离，与端口无关。本地开发目前是五个独立的源，页面要分别跨源调用三个后端。

### 现状：五个源，各连各的

```mermaid
flowchart LR
  W["建模工作区 · localhost:5173"] --> A["认证服务 · :4020"]
  W --> P["业务 API · :4000"]
  W --> M["监控 API · :4010"]
  D["监控大屏 · localhost:5174"] --> A
  D --> M
  S["脚本 / 监控 SDK"] --> A
  S --> P
  S --> M
```

| 进程                  | 目录                              | 默认源                  | 网关日志里的名字   |
| --------------------- | --------------------------------- | ----------------------- | ------------------ |
| 3D 建模工作区（Vite） | `apps/frontend/web`               | `http://localhost:5173` | `web`              |
| 监控大屏（Vite）      | `apps/frontend/monitor-dashboard` | `http://localhost:5174` | `monitorDashboard` |
| 认证服务              | `apps/backend/auth`               | `http://localhost:4020` | `auth`             |
| 业务 API              | `apps/backend/api`                | `http://localhost:4000` | `businessApi`      |
| 监控 API              | `apps/backend/monitor-api`        | `http://localhost:4010` | `monitorApi`       |

由此产生三个问题：

1. **浏览器来源白名单分散在各服务。** 每个服务各自维护 CORS 白名单（`CORS_ORIGINS`、`CORS_ORIGIN`、`MONITOR_CORS_ORIGINS`），每新增一个浏览器源就要在三处同步修改。
2. **主机名一致性要求是隐式的。** Refresh Cookie 按主机和路径隔离（名称 `3d_studio_rt`，`Path=/api/v1/auth`）。对 `SameSite=Lax` 而言，`localhost` 与 `127.0.0.1` 属于不同站点；在页面、认证服务与各 API 之间混用两者会静默丢失凭证。
3. **缺少统一的 API 入口。** 两个前端和临时脚本各自需要配置三个基础地址，路由规则也没有一处集中可见、可改的地方。前端虽已用 `VITE_*` 管理各自的基础地址，但跨源白名单仍由三个服务分别维护。

`deploy/` 下的 nginx 配置只是静态托管示例，并不参与本地开发链路。

### 加了网关之后：所有人只认识 8080

```mermaid
flowchart LR
  C["页面 / 脚本 / 监控 SDK"] -->|"只访问 localhost:8080"| G["dev-gateway · :8080"]
  G -->|"/api/v1/auth/**"| A["认证服务 · :4020"]
  G -->|"/api/v1/events、/api/v1/aggregate"| M["监控 API · :4010"]
  G -->|"/api/v1/**"| P["业务 API · :4000"]
  G -->|"/monitor/**，去掉前缀"| D["监控大屏 Vite · :5174"]
  G -->|"/**（含页面与 HMR）"| W["工作区 Vite · :5173"]
```

网关只做三件事：**匹配路由、转发请求、记录日志**。CORS、认证、限流、重试都仍然由原来的服务或浏览器负责。

## 它做什么，不做什么

**做：**

- 提供本地唯一入口 `http://localhost:8080`，把浏览器、监控大屏、脚本与 SDK 的流量按路由表转发到上述五个进程。
- 以 `gateway.config.json` 作为路由、日志、访问控制与服务适配的唯一来源（仓库自带默认配置）；监控大屏的「网关配置」页面经受保护的管理接口读取、修改并热应用这份配置。
- 保持 HTTP 语义透明：不解析请求体、不处理 CORS、不代理由路由转发的请求做认证、不重试；除规则声明 `stripPrefix` 外，不改写路径。
- 仅绑定回环地址；结构化日志遵循与其他服务一致的脱敏规则；使用桩上游（stub upstream）做本地集成测试。
- 通过 `@3d-studio/monitor-node` 向监控 API 上报请求事件、慢请求、进程指标与未预期异常；默认关闭，开关与地址走 `MONITOR_*` 环境变量，与业务 API、认证服务一致。

**不做：**

- 生产反向代理、TLS 终止或暴露到公网。
- 代理由路由转发的请求的认证、鉴权、会话处理或限流。Access Token、Refresh Cookie、Origin 守卫与限流仍由各服务自己负责；只有网关自己的配置管理接口需要校验登录令牌。
- 掩盖故障的健康聚合：网关只报告上游可达性，绝不用兜底响应代替真实上游。
- 服务发现、负载均衡、熔断、缓存或压缩。

## 一个请求的完整旅程

以登录后加载项目列表为例，请求如下：

```bash
curl -i "http://localhost:8080/api/v1/projects?limit=20&offset=0" \
  -H "x-request-id: req-20261231-001" \
  -H "Authorization: Bearer <accessToken>"
```

网关按顺序做四件事：

1. **确定请求 ID**：请求头带了合法的 `x-request-id` 就沿用；没带或格式不合法就生成一个 UUID。
2. **匹配路由**：按「路由」一节的顺序逐行比对，命中第 6 行 `/api/v1/**`，目标是业务 API。
3. **流式转发**：把方法、路径、查询串、请求头和请求体原样转给 `http://127.0.0.1:4000/api/v1/projects?limit=20&offset=0`；只把 `Host` 改成上游主机名，并重写 `X-Forwarded-*`。
4. **原样返回并记日志**：上游返回什么就带回什么，响应头附上同一个 `x-request-id`，同时写一条访问日志。

```mermaid
sequenceDiagram
  participant C as 客户端（页面 / 脚本 / SDK）
  participant G as dev-gateway :8080
  participant U as 上游服务（认证 / 业务 API / 监控 API / Vite）

  C->>G: 请求（路径、查询串、Cookie、Origin）
  G->>G: 校验或生成 x-request-id
  G->>G: 按路由表从上到下匹配
  alt 命中某一行
    G->>U: 流式转发（路径、头、请求体原样；改写 Host 与 X-Forwarded-*）
    alt 上游在超时内返回响应
      U-->>G: 响应（状态码、Set-Cookie、CORS 头、响应体）
      G-->>C: 原样返回，响应头带 x-request-id
      G->>G: 写访问日志 outcome=proxied
    else 上游拒绝连接，或在响应头之前重置
      G-->>C: 502 统一外壳（data.requestId）
      G->>G: 记日志 gateway.upstream.unavailable
    else 超过 services.upstreamTimeoutMs
      G-->>C: 504 统一外壳（data.requestId）
      G->>G: 记日志 gateway.upstream.timeout
    end
  else 是 GET /healthz 或 GET /healthz/upstreams
    G-->>C: 网关自己响应（存活检查或探测上游）
    G->>G: 写访问日志 outcome=local（debug 级别）
  end
```

客户端收到的响应（业务 API 正常返回时）：

```http
HTTP/1.1 200 OK
x-request-id: req-20261231-001
content-type: application/json; charset=utf-8
```

```json
{
  "data": { "...": "业务 API 返回的数据原样透传" },
  "msg": "操作成功",
  "code": 200
}
```

如果中途失败，客户端收到的就是网关自己生成的外壳响应，具体见「错误与超时」。

## 路由

网关内部固定端点在路由表之前匹配：`GET /healthz`、`GET /healthz/upstreams` 与 `/_gateway/**` 永远由网关自己处理，不能被路由表覆盖。其余请求按 `gateway.config.json` 中的规则顺序匹配，先命中者生效；匹配以完整的路径段为单位，不做宽松的字符串前缀匹配。下图是仓库自带默认路由表的处理结果，这张表可在监控大屏的「网关配置 → 路由处理」页面调整（见「网关配置页面」）。

```mermaid
flowchart TD
  S["收到请求"] --> Q0{"路径为 /healthz、/healthz/upstreams 或 /_gateway 及其子路径？"}
  Q0 -->|"是"| H["网关自己响应：健康检查或配置管理接口"]
  Q0 -->|"否"| Q1{"路径为 /api/v1/auth 或其子路径？"}
  Q1 -->|"是"| R1["认证服务 :4020 · 路径不变"]
  Q1 -->|"否"| Q2{"路径为 /api/v1/events 或其子路径？"}
  Q2 -->|"是"| R2["监控 API :4010 · 路径不变"]
  Q2 -->|"否"| Q3{"路径为 /api/v1/aggregate 或其子路径？"}
  Q3 -->|"是"| R2
  Q3 -->|"否"| Q4{"路径以 /api/v1/ 开头？"}
  Q4 -->|"是"| R3["业务 API :4000 · 路径不变"]
  Q4 -->|"否"| Q5{"路径为 /monitor 或其子路径？"}
  Q5 -->|"是"| R4["监控大屏 Vite :5174 · 去掉 /monitor 前缀"]
  Q5 -->|"否"| R5["工作区 Vite :5173 · 路径不变"]
```

同一张表的文字版：

| 顺序 | 匹配规则                                      | 转给谁                | 上游收到的路径       | 典型用途                                         |
| ---- | --------------------------------------------- | --------------------- | -------------------- | ------------------------------------------------ |
| 1    | `GET /healthz`                                | 网关自身              | —                    | 网关进程存活检查                                 |
| 2    | `GET /healthz/upstreams`                      | 网关自身              | —                    | 逐个探测上游可达性                               |
| 3    | `/api/v1/auth` 及 `/api/v1/auth/**`           | 认证服务 `:4020`      | 不变                 | 注册、登录、刷新、登出、me、JWKS                 |
| 4    | `/api/v1/events` 及 `/api/v1/events/**`       | 监控 API `:4010`      | 不变                 | 遥测上报（POST）与查询（GET）                    |
| 5    | `/api/v1/aggregate` 及 `/api/v1/aggregate/**` | 监控 API `:4010`      | 不变                 | 监控大屏聚合查询                                 |
| 6    | `/api/v1/**`                                  | 业务 API `:4000`      | 不变                 | 项目、资源、生成任务、业务 OpenAPI、业务健康检查 |
| 7    | `/monitor` 及 `/monitor/**`                   | 监控大屏 Vite `:5174` | 去掉 `/monitor` 前缀 | 监控大屏页面、静态资源、HMR WebSocket            |
| 8    | `/**`                                         | 工作区 Vite `:5173`   | 不变                 | 建模工作区页面、静态资源、HMR WebSocket          |

具体请求走一遍：

| 客户端请求                                                    | 命中行 | 上游实际收到                                                   |
| ------------------------------------------------------------- | ------ | -------------------------------------------------------------- |
| `POST http://localhost:8080/api/v1/auth/login`                | 3      | `POST http://127.0.0.1:4020/api/v1/auth/login`                 |
| `GET http://localhost:8080/api/v1/auth/.well-known/jwks.json` | 3      | `GET http://127.0.0.1:4020/api/v1/auth/.well-known/jwks.json`  |
| `GET http://localhost:8080/api/v1/projects?limit=20&offset=0` | 6      | `GET http://127.0.0.1:4000/api/v1/projects?limit=20&offset=0`  |
| `POST http://localhost:8080/api/v1/events`                    | 4      | `POST http://127.0.0.1:4010/api/v1/events`                     |
| `GET http://localhost:8080/api/v1/aggregate?from=...`         | 5      | `GET http://127.0.0.1:4010/api/v1/aggregate?from=...`          |
| `GET http://localhost:8080/api/v1/health`                     | 6      | `GET http://127.0.0.1:4000/api/v1/health`                      |
| `GET http://localhost:8080/monitor/assets/js/index-abc.js`    | 7      | `GET http://127.0.0.1:5174/assets/js/index-abc.js`             |
| `GET http://localhost:8080/projects/42`                       | 8      | `GET http://127.0.0.1:5173/projects/42`（由 Vite 做 SPA 回退） |

规则：

- 第 3、4、5 行都按路径段匹配：`/api/v1/auth`、`/api/v1/auth/login`、`/api/v1/events` 命中对应行；而 `/api/v1/authorize`、`/api/v1/events-retention` 不命中第 3、4 行，落入第 6 行归业务 API。
- 监控的两个路径排在业务 catch-all 之前，因为 `apps/backend/monitor-api` 提供 `/api/v1/events` 与 `/api/v1/aggregate`，`/api/v1` 下的其余路径归业务 API 所有。
- `/api/v1/health` 与 `/api/v1/openapi.json` 按第 6 行归属业务 API。认证服务的健康检查在根路径 `/health`，其 OpenAPI 同样挂在 `/api/v1/openapi.json`，经网关时由业务 API 响应；认证服务与监控 API 的 OpenAPI 文档仍可直接访问各自端口，是否增加网关别名留到确有消费方时再定。
- 前缀改写只对声明 `stripPrefix: true` 的规则生效：默认表里是第 7 行，`/monitor` 与 `/monitor/` 都改写为 `/`，`/monitor/<x>` 改写为 `/<x>`；其余规则一律保留原始路径与查询串。页面配置后任何前缀规则都可开启改写，语义见「网关配置页面」。
- 第 8 行 `/**` 是默认路由表里的兜底规则（对应 `match.path` 为 `/` 的前缀匹配），由工作区 Vite 做 SPA 回退。路由表可编辑后，若没有启用规则命中请求，网关返回自己的 404 统一外壳（`msg` 为「未找到匹配的路由」），不再假定兜底规则一定存在；资源或接口的 404 仍由对应上游产生并原样透传。
- 所有方法都原样转给命中的上游，包括 `OPTIONS`。同源调用不产生预检；若跨源客户端发来预检请求，网关也把它转给上游 CORS 中间件，不自行应答。
- 方法级拒绝（405）由上游决定，不由网关决定。网关不跟随上游重定向，`Location` 原样返回。
- 服务适配中的 `baseUrl` 缺失或格式非法时配置校验失败、启动直接失败；不自动探测端口，也不静默兜底。配置文件缺失或任意字段校验失败时同样启动失败，不在代码里内置第二份默认配置。

## 单源接入改动

采用单源方案后，浏览器里只存在 `http://localhost:8080` 一个源：页面、静态资源、API 与 HMR 全走它，跨源预检随之消失。启动后各地址对应的内容如下：

| 访问地址                                         | 实际内容                             | 由谁处理                                |
| ------------------------------------------------ | ------------------------------------ | --------------------------------------- |
| `http://localhost:8080/`                         | 建模工作区页面                       | 工作区 Vite `:5173`                     |
| `http://localhost:8080/projects/42`              | 工作区前端路由（SPA 回退）           | 工作区 Vite `:5173`                     |
| `http://localhost:8080/monitor/`                 | 监控大屏页面（含「网关配置」配置页） | 监控大屏 Vite `:5174`（前缀改写为 `/`） |
| `http://localhost:8080/_gateway/config`          | 网关配置管理接口（默认需登录令牌）   | 网关自身                                |
| `http://localhost:8080/api/v1/auth/login`        | 登录接口                             | 认证服务 `:4020`                        |
| `http://localhost:8080/api/v1/projects?limit=20` | 项目列表接口                         | 业务 API `:4000`                        |
| `http://localhost:8080/api/v1/events`            | 遥测上报与查询                       | 监控 API `:4010`                        |
| `http://localhost:8080/healthz`                  | 网关存活检查                         | 网关自身                                |
| `ws://localhost:8080/`（HMR）                    | 工作区热更新                         | 工作区 Vite `:5173`                     |
| `ws://localhost:8080/monitor/`（HMR）            | 监控大屏热更新                       | 监控大屏 Vite `:5174`（去掉前缀后转发） |

这个方案需要三项配套改动，和网关一起上线：

**1. 前端环境变量改指网关源**

```dotenv
# apps/frontend/web/.env
VITE_API_BASE_URL=http://localhost:8080
VITE_AUTH_BASE_URL=http://localhost:8080
VITE_MONITOR_API_BASE_URL=http://localhost:8080

# apps/frontend/monitor-dashboard/.env
VITE_AUTH_BASE_URL=http://localhost:8080
VITE_MONITOR_API_BASE_URL=http://localhost:8080
# 仅本地开发设置：启用「网关配置」配置页；生产构建不设置该变量，页面隐藏
VITE_GATEWAY_ADMIN_BASE_URL=http://localhost:8080
```

- `VITE_*` 只填服务源地址，不带 `/api/v1`。前端的 `normalizeBaseUrl` 只剥离一层版本前缀，误填成 `http://localhost:8080/api/v1` 虽会被纠正，但脚本或其他工具不会自动纠正。
- 监控 SDK 的 `VITE_MONITOR_API_BASE_URL` 同样改为网关源：SDK 以 `<baseUrl>/api/v1/events` 上报，命中网关第 4 行进入监控 API；`VITE_MONITOR_ENABLED` 默认仍为 `false`。

**2. 三个服务的白名单加入 `http://localhost:8080`**

认证服务 `CORS_ORIGINS`、业务 API `CORS_ORIGIN`、监控 API `MONITOR_CORS_ORIGINS` 都要包含 `http://localhost:8080`。页面同源后浏览器不再发预检，但认证服务的 Origin 守卫仍会核对刷新、登出请求的 `Origin`，各服务的 CORS 响应头也仍按白名单生成。

**3. 两个 Vite 开发服务器的配置**

- 监控大屏配置 `base: '/monitor/'`（当前没有前端路由库，无需路由 basename 调整）。
- 两个 Vite 开发服务器都改为 `strictPort: true`（当前默认允许端口顺延）。网关按固定端口配置上游地址，端口冲突顺延会让配置的地址悄悄失效，必须让 Vite 启动失败而不是换端口。

**主机名规则**：页面、网关与服务地址一律写主机名 `localhost`，不要混用 `127.0.0.1`。对 `SameSite=Lax` 而言 `127.0.0.1` 属于另一站点，Refresh Cookie 不会被携带。网关连上游用 `127.0.0.1` 是服务端之间的连接，浏览器看不到，不影响 Cookie。

### 登录与刷新在网关上的样子

```mermaid
sequenceDiagram
  participant B as 浏览器
  participant G as dev-gateway :8080
  participant A as 认证服务 :4020
  participant P as 业务 API :4000

  B->>G: POST /api/v1/auth/login
  Note right of B: 带 Origin: http://localhost:8080 与 x-3d-studio-client: 1
  G->>A: 命中 /api/v1/auth/**，路径与头原样转发
  A-->>G: 200 响应体（含 accessToken）+ Set-Cookie 头（3d_studio_rt，Path=/api/v1/auth，HttpOnly，SameSite=Lax）
  G-->>B: 响应与 Set-Cookie 原样返回，不改写 Domain 与 Path
  Note over B: Cookie 存在 localhost 主机名下，与端口无关

  B->>G: POST /api/v1/auth/refresh（自动带上 Cookie）
  G->>A: 原样转发
  A-->>G: 200 新 Access Token 与轮换后的 Set-Cookie
  G-->>B: 原样返回

  B->>G: GET /api/v1/projects（Authorization: Bearer ...）
  G->>P: 命中第 6 行，原样转发
  P-->>G: 200 统一响应体
  G-->>B: 原样返回
```

具体看一次登录的 `curl`：

```bash
curl -i -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -H "Origin: http://localhost:8080" \
  -H "x-3d-studio-client: 1" \
  -d '{"email":"dev@example.com","password":"<password>"}'
```

响应头里会带：

```http
HTTP/1.1 200 OK
x-request-id: req-20261231-001
Set-Cookie: 3d_studio_rt=...; Path=/api/v1/auth; HttpOnly; SameSite=Lax
```

工作区页面（`/`）与监控大屏页面（`/monitor/`）现在同在 `http://localhost:8080` 下，登录后 Cookie 存在 `localhost` 主机名下，下次 `POST /api/v1/auth/refresh` 会自动带上它。刷新与登出时认证服务核对 `Origin`（此时为 `http://localhost:8080`）与 `x-3d-studio-client` 头，所以 8080 必须在该服务的白名单里；网关只负责原样透传，不参与判断。

## 网关配置页面

网关的运行配置统一放在 `apps/backend/dev-gateway/gateway.config.json`：路由处理、日志记录、访问控制与服务适配都从这一个文件读取，仓库自带默认文件。监控大屏新增「网关配置」页面，用四个标签页查看和修改这些配置；保存时一次性提交整份配置文档，校验通过后立即热应用并原子写回文件，重启后仍然有效。

页面**只能通过 `http://localhost:8080/monitor/` 打开**：管理接口与页面同源，网关管理接口不返回任何 CORS 头，也不应答跨源预检；直接访问 `http://localhost:5174` 时页面会提示改从 8080 进入。生产构建不设置 `VITE_GATEWAY_ADMIN_BASE_URL`，菜单项不显示、也不发送任何管理请求。

### 页面组成

顶部菜单在「概览 / 前端错误 / 后端错误」后增加「网关配置」，页面顶部固定显示当前 `revision`、未保存标记、「重新加载」与「保存并生效」，下方是四个标签页：

| 标签页   | 配置内容                                                              | 主要用途                                       |
| -------- | --------------------------------------------------------------------- | ---------------------------------------------- |
| 路由处理 | `routes[]`：匹配路径、匹配方式、目标上游、前缀改写、WebSocket、启停等 | 决定每个请求交给哪个服务、路径怎么改写         |
| 日志记录 | `logging`：日志级别、是否落盘、单文件上限、保留天数                   | 调整终端与文件日志的详细程度和轮转保留策略     |
| 访问控制 | `access.admin` 与管理接口保护；各路由的登录校验、允许方法汇总         | 控制谁能调用管理接口、哪些路由需要网关先验令牌 |
| 服务适配 | `services`：上游适配器（地址、健康检查路径）与超时                    | 管理上游服务地址、健康检查路径与请求超时       |

- 四个标签页共享同一份草稿；切换标签不会丢失未保存的修改，对应标签显示未保存圆点。离开页面或有未保存改动时二次确认。
- 「保存并生效」提交整份文档，成功后显示新 `revision` 并清空未保存标记；服务端返回 409 时提示其他页面已修改，引导重新加载而不是覆盖。
- 服务端校验失败返回 400，`details[].path`（如 `routes[2].match.path`、`logging.retentionDays`、`services.adapters[1].baseUrl`）直接定位到对应标签页与字段。
  |     |     |
  | --- | --- |
- 页面底部固定列出「内置端点（只读）」：`GET /healthz`、`GET /healthz/upstreams`、`GET|PUT /_gateway/config`，说明它们始终先于路由表匹配、不能在页面上修改或删除。

### 路由处理

「路由处理」标签页按生效顺序列出可编辑规则，列为「顺序、启用、名称、匹配路径、匹配方式、目标上游、去掉前缀、WebSocket、操作」。操作提供上移、下移、编辑、删除，表头上方提供「新增路由」。

新增 / 编辑规则的弹窗字段：

| 字段                | 控件                                         | 约束与说明                                                               |
| ------------------- | -------------------------------------------- | ------------------------------------------------------------------------ |
| 名称                | 输入框                                       | 1–32 个字符，仅用于页面与日志展示                                        |
| 匹配路径            | 输入框                                       | 必须以 `/` 开头；不能含查询串、`#`、空白或 `*`；除 `/` 外不能以 `/` 结尾 |
| 匹配方式            | 单选：前缀 / 精确                            | 前缀按路径段匹配自身与所有子路径；精确只匹配完全相等的路径               |
| 处理方式            | 下拉：代理到上游（本期唯一）                 | 预留扩展位；本期不提供直接返回固定响应或 mock                            |
| 目标上游            | 下拉：服务适配中的全部适配器                 | 选项来自「服务适配」标签页，默认五个；不能填任意 URL                     |
| 去掉匹配前缀        | 开关                                         | 仅「前缀匹配且路径不为 `/`」时可开；开启后转发时剥掉匹配到的前缀         |
| 允许 WebSocket 升级 | 开关                                         | 仅对 `Upgrade` 请求生效；关闭时该规则的升级请求直接断开                  |
| 登录校验            | 单选：跟随上游 / 网关先验令牌                | 前者透传由上游判断；后者要求请求带有效的 Access Token，网关先校验再转发  |
| 允许的 HTTP 方法    | 多选：GET/POST/PUT/PATCH/DELETE/OPTIONS/HEAD | 留空表示全部放行；非空时未列出的方法由网关返回 405，并带 `Allow` 响应头  |
| 启用                | 开关                                         | 关闭后匹配到该规则会继续尝试后面的规则                                   |

- 保存前页面会检测新配置是否还能把 `/monitor` 转发到 `monitorDashboard`（前缀匹配且去掉前缀）；若不能，弹出二次确认，提示保存后本页面可能无法再打开、需手动编辑 `gateway.config.json` 重启恢复。
- `websocket: true` 的规则不能同时开启「网关先验令牌」（浏览器升级请求无法携带 `Authorization`），且「允许的方法」为空或必须包含 `GET`，否则校验失败。

### 日志记录

「日志记录」标签页表单：

| 字段             | 控件                                                                     | 约束与默认值                                          |
| ---------------- | ------------------------------------------------------------------------ | ----------------------------------------------------- |
| 日志级别         | 下拉：`trace` / `debug` / `info` / `warn` / `error` / `fatal` / `silent` | 默认 `info`；`silent` 关闭全部输出                    |
| 写入文件         | 开关                                                                     | 默认开启（测试环境默认关闭）；控制是否同时写文件日志  |
| 单文件上限       | 数字输入（字节，辅助显示 MiB）                                           | 正整数，默认 `10485760`（10 MiB），沿用其他服务的约定 |
| 日志保留天数     | 数字输入（天）                                                           | 1–365 的整数，默认 `30`                               |
| 日志目录（只读） | 文本                                                                     | 来自启动环境变量 `GATEWAY_LOG_DIR`，不在页面修改      |

保存后的生效方式：

- 日志级别立即生效（`logger.level` 切换），影响之后的终端与文件日志；不需要重启。
- 「写入文件」开关立即打开或关闭文件输出流；关闭时停止写入并结束现有流，打开时从当前 UTC 日期文件继续写。
- 单文件上限在下一次写文件时参与轮转判断；保留天数在保存时触发一次过期清理，之后按日轮转时继续执行。
- 日志格式、按 `logType` 分文件与每日轮转规则不变，仍与 `docs/operations.md` 一致。

### 访问控制

「访问控制」标签页分两块：

**1. 管理接口保护（`access.admin`）**

| 字段             | 控件     | 约束与默认值                                                                                                       |
| ---------------- | -------- | ------------------------------------------------------------------------------------------------------------------ |
| 要求登录令牌     | 开关     | 默认开启；关闭后管理接口只校验来源与客户端头，不再验签 Access Token                                                |
| 允许的浏览器来源 | 标签列表 | 绝对 Origin（`http://host[:port]`，不带路径），默认 `http://localhost:8080` 与 `http://127.0.0.1:8080`，不允许重复 |

- 关闭「要求登录令牌」或把当前页面来源从白名单移除前，页面弹出二次确认并说明：保存后管理接口将不再接受当前登录态或当前来源，需要手工编辑 `gateway.config.json` 并重启网关恢复。保存后下一个请求即按新设置校验；当前正在处理的请求不受影响。
- `Origin` 只对浏览器请求生效：带 `Origin` 的请求必须在白名单内，不带 `Origin` 的脚本仍须携带 `x-3d-studio-client: 1`，以及（开启时）有效令牌。
- 修改 `GATEWAY_PORT` 启动变量后，需要同步把新来源加入白名单，否则管理页会被 403 拒绝；页面在保存时对「当前页面来源不在新白名单中」给出明确提示。

**2. 路由访问策略汇总**

- 以只读表格列出生效顺序的每条路由：启用、名称、匹配路径、登录校验（跟随上游 / 网关先验令牌）、允许方法、WebSocket；点击「编辑」跳到「路由处理」标签页并打开同一弹窗。
- 选择「网关先验令牌」时，网关校验 `Authorization: Bearer <Access JWT>`（JWKS 来自服务适配中 `auth` 适配器的 `baseUrl` 拼接 `AUTH_JWKS_PATH`），缺失、过期或验签失败直接返回 401 与 `WWW-Authenticate: Bearer`，请求不再转发；校验通过后仍原样转发 `Authorization`，上游继续做自己的鉴权。选择「跟随上游」时网关不做校验。
- 「允许的方法」非空时，未列出的方法在网关返回 405，响应头 `Allow` 列出允许的方法，事件 `gateway.route.methodNotAllowed`；列有 `OPTIONS` 时预检请求照常转发给上游。该限制对 `Upgrade` 同样生效（必须在允许方法中或留空且 `websocket: true`）。

### 服务适配

「服务适配」标签页管理 `services`：

- **上游适配器列表**：列为「标识、显示名称、基础地址、健康检查路径、操作」。仓库默认五个适配器：
  | 标识               | 显示名称   | 基础地址                | 健康检查路径     |
  | ------------------ | ---------- | ----------------------- | ---------------- |
  | `auth`             | 认证服务   | `http://127.0.0.1:4020` | `/health`        |
  | `businessApi`      | 业务 API   | `http://127.0.0.1:4000` | `/api/v1/health` |
  | `monitorApi`       | 监控 API   | `http://127.0.0.1:4010` | `/api/v1/health` |
  | `monitorDashboard` | 监控大屏   | `http://127.0.0.1:5174` | `/`              |
  | `web`              | 建模工作区 | `http://127.0.0.1:5173` | `/`              |
- **新增 / 编辑适配器弹窗**：
  - 标识 `id`：创建后不可修改，匹配 `^[a-z][A-Za-z0-9-]{1,31}$`，全局唯一；路由的「目标上游」下拉会立即出现新适配器。
  - 显示名称：1–32 个字符。
  - 基础地址 `baseUrl`：绝对 `http://` 或 `https://` 地址，不带查询串与 `#`，末尾 `/` 归一化去掉。
  - 健康检查路径 `healthPath`：以 `/` 开头的绝对路径，不带查询串、`#` 或空白。
  - 删除：被任何路由（不论启用与否）引用的适配器、以及系统保留的 `auth` 适配器不能删除，校验失败返回具体原因。
- **超时设置**：`upstreamTimeoutMs`（上游响应超时，默认 `30000`，必须大于业务 API 的 `REQUEST_TIMEOUT_MS`，默认 15 秒）与 `healthTimeoutMs`（健康探测单上游超时，默认 `1000`，正整数）。
- 生效方式：下一个转发请求或升级请求使用新的 `baseUrl` 与 `upstreamTimeoutMs`，已建立连接不受影响；`/healthz/upstreams` 按新适配器列表与 `healthTimeoutMs` 探测；页面路由里的上游名称与健康检查结果随新配置刷新。
- `auth` 适配器的 `baseUrl` 同时决定管理接口与路由级登录校验验签时拉取 JWKS 的位置（拼接 `AUTH_JWKS_PATH`），修改后按新地址重建验签器；地址写错会让两类验签全部失败，保存前页面给出二次确认，恢复方式仍是手工编辑配置文件后重启网关。

### 配置模型与默认 `gateway.config.json`

```json
{
  "revision": 1,
  "logging": {
    "level": "info",
    "toFile": true,
    "maxFileBytes": 10485760,
    "retentionDays": 30
  },
  "access": {
    "admin": {
      "requireAccessToken": true,
      "allowedOrigins": ["http://localhost:8080", "http://127.0.0.1:8080"]
    }
  },
  "services": {
    "upstreamTimeoutMs": 30000,
    "healthTimeoutMs": 1000,
    "adapters": [
      {
        "id": "auth",
        "name": "认证服务",
        "baseUrl": "http://127.0.0.1:4020",
        "healthPath": "/health"
      },
      {
        "id": "businessApi",
        "name": "业务 API",
        "baseUrl": "http://127.0.0.1:4000",
        "healthPath": "/api/v1/health"
      },
      {
        "id": "monitorApi",
        "name": "监控 API",
        "baseUrl": "http://127.0.0.1:4010",
        "healthPath": "/api/v1/health"
      },
      {
        "id": "monitorDashboard",
        "name": "监控大屏",
        "baseUrl": "http://127.0.0.1:5174",
        "healthPath": "/"
      },
      {
        "id": "web",
        "name": "建模工作区",
        "baseUrl": "http://127.0.0.1:5173",
        "healthPath": "/"
      }
    ]
  },
  "routes": [
    {
      "id": "auth",
      "name": "认证服务",
      "enabled": true,
      "match": { "path": "/api/v1/auth", "type": "prefix" },
      "access": { "requireAuth": false, "allowedMethods": [] },
      "handler": {
        "type": "proxy",
        "upstream": "auth",
        "stripPrefix": false,
        "websocket": false
      }
    },
    {
      "id": "monitor-events",
      "name": "监控事件",
      "enabled": true,
      "match": { "path": "/api/v1/events", "type": "prefix" },
      "access": { "requireAuth": false, "allowedMethods": [] },
      "handler": {
        "type": "proxy",
        "upstream": "monitorApi",
        "stripPrefix": false,
        "websocket": false
      }
    },
    {
      "id": "monitor-aggregate",
      "name": "监控聚合查询",
      "enabled": true,
      "match": { "path": "/api/v1/aggregate", "type": "prefix" },
      "access": { "requireAuth": false, "allowedMethods": [] },
      "handler": {
        "type": "proxy",
        "upstream": "monitorApi",
        "stripPrefix": false,
        "websocket": false
      }
    },
    {
      "id": "business-api",
      "name": "业务 API",
      "enabled": true,
      "match": { "path": "/api/v1", "type": "prefix" },
      "access": { "requireAuth": false, "allowedMethods": [] },
      "handler": {
        "type": "proxy",
        "upstream": "businessApi",
        "stripPrefix": false,
        "websocket": false
      }
    },
    {
      "id": "monitor-dashboard",
      "name": "监控大屏",
      "enabled": true,
      "match": { "path": "/monitor", "type": "prefix" },
      "access": { "requireAuth": false, "allowedMethods": [] },
      "handler": {
        "type": "proxy",
        "upstream": "monitorDashboard",
        "stripPrefix": true,
        "websocket": true
      }
    },
    {
      "id": "web",
      "name": "建模工作区",
      "enabled": true,
      "match": { "path": "/", "type": "prefix" },
      "access": { "requireAuth": false, "allowedMethods": [] },
      "handler": {
        "type": "proxy",
        "upstream": "web",
        "stripPrefix": false,
        "websocket": true
      }
    }
  ]
}
```

匹配与改写语义：

- 规则按数组顺序匹配，命中第一条 `enabled: true` 的规则；都不命中时返回网关 404 外壳（见「错误与超时」）。
- `prefix` 以路径段为边界：`/api/v1/auth` 命中 `/api/v1/auth`、`/api/v1/auth/login`，不命中 `/api/v1/authorize`；`path: "/"` 的前缀匹配命中所有路径，是兜底规则的写法。
- `exact` 只命中完全相等的路径，不做子路径匹配。
- `stripPrefix: true` 只允许用于 `prefix` 且 `path` 不为 `/` 的规则；转发路径为原路径去掉匹配前缀后的部分，结果为空时补 `/`，查询串保持不变。例如 `/monitor` → `/`、`/monitor/` → `/`、`/monitor/assets/x.js` → `/assets/x.js`、`/monitor/a?x=1` → `/a?x=1`。
- `websocket: false` 的规则不参与 `Upgrade` 转发；`/api/v1/**` 下的默认规则都关闭它。
- 保留路径：任何规则的 `match.path` 都不能等于或位于 `/healthz`、`/_gateway` 之下；这两组路径固定由网关自己处理。
- 路由访问控制：`access.requireAuth` 为 `true` 时先验 Access Token，`false` 时透传由上游判断；`access.allowedMethods` 只允许标准方法集合内不重复的项，空数组表示全部放行；`websocket: true` 时必须 `requireAuth: false` 且 `allowedMethods` 为空或包含 `GET`。
- 服务引用：每条路由的 `handler.upstream` 必须引用 `services.adapters` 中存在的适配器 `id`；`auth` 适配器必须保留；被路由引用的适配器不能删除。五个默认适配器之外的适配器可自由新增、改名、改地址与健康检查路径，但 `id` 创建后不可变。
- 服务端校验：`revision` 为正整数；`routes` 为 1–50 条且至少一条启用；路由 `id` 唯一并匹配 `^[a-z][a-z0-9-]{1,31}$`，`name` 去空格后 1–32 字，`handler.type` 目前只能是 `proxy`；路径是否与其他规则重叠不做拒绝，顺序由用户负责。
- 日志校验：`logging.level` 属于标准 pino 级别；`toFile` 为布尔值；`maxFileBytes` 为正整数；`retentionDays` 为 1–365 的整数。
- 访问控制校验：`access.admin.requireAccessToken` 为布尔值；`allowedOrigins` 的每项是合法的 `http://` 或 `https://` 绝对 Origin（不带路径、查询串与 `#`），不允许重复。
- 服务适配校验：适配器 `id` 唯一并匹配 `^[a-z][A-Za-z0-9-]{1,31}$`、不可重复；`baseUrl` 是绝对 `http://` 或 `https://` 地址（不带查询串与 `#`，末尾 `/` 归一化去掉）；`healthPath` 以 `/` 开头（不带查询串、`#`、空白）；`upstreamTimeoutMs` 必须大于业务 API 的 `REQUEST_TIMEOUT_MS`（默认 15000）；`healthTimeoutMs` 为正整数。
- 文件缺失、JSON 解析失败或任意一项校验不通过时网关启动失败并输出具体字段路径，不回退到代码内置默认值。运行期间手动改 `gateway.config.json` 不会热加载，需要重启；页面保存走管理接口，会即时热应用。

### 管理接口

`/_gateway` 下的端点固定在路由表之前匹配，只由网关本机提供，不代理、不记录请求体。

| 方法与路径             | 作用         | 请求体                       | 成功响应                             |
| ---------------------- | ------------ | ---------------------------- | ------------------------------------ |
| `GET /_gateway/config` | 读取当前配置 | —                            | `ApiResponse<GatewayConfigDocument>` |
| `PUT /_gateway/config` | 整体替换配置 | `{ revision, ... }` 完整文档 | 新的完整文档（`revision` 加 1）      |

`GET` 返回的 `data` 就是「配置模型与默认 `gateway.config.json`」一节的完整文档（`revision` 为当前值）；响应外壳统一为 `{ data, msg, code }`，失败响应为 `{ data: { requestId, details? }, msg, code }`。

管理接口的中间件顺序：

1. **来源守卫**：必须携带 `x-3d-studio-client: 1`；带 `Origin` 时必须在当前配置的 `access.admin.allowedOrigins` 内；`/_gateway` 路径不挂 CORS 中间件、不回应预检。缺头或来源不符返回 403，不区分原因细节。
2. **登录鉴权**：`access.admin.requireAccessToken` 为 `true`（默认）时校验 `Authorization: Bearer <Access JWT>`，复用 `@3d-studio/auth-jwt` 的验签器；JWKS 地址由服务适配中 `auth` 适配器的 `baseUrl` 拼接 `AUTH_JWKS_PATH` 得到，`issuer` 取 `AUTH_ISSUER`，`audiences` 接受 `AUTH_AUDIENCE_API` 与 `AUTH_AUDIENCE_MONITOR_API`。缺失、过期或验签失败返回 401；认证服务不可用导致拉不到 JWKS 时同样返回 401 并记录 `warn`，不绕过校验。该开关为 `false` 时跳过此步。
3. **请求体解析**：只对 `/_gateway` 挂载 `express.json({ limit: '64kb' })`，超限返回 413；全局仍不注册请求体解析，保证转发链路流式。
4. **校验与准备**：用 zod 校验完整文档，并预先打开需要启用的新日志文件流（若配置要求写入文件）。
5. **保存与提交**：先原子写回配置文件并递增 `revision`，再一次性提交内存配置（路由快照、日志器、访问控制、服务适配）；任一步失败都不提交，旧配置继续生效。

| 情况                             | 状态码 | 处理                                                            |
| -------------------------------- | ------ | --------------------------------------------------------------- |
| 文档结构或字段校验失败           | 400    | 返回 `data.details` 字段错误，旧配置与文件都不变                |
| 未登录、令牌过期或验签失败       | 401    | 返回统一外壳，`WWW-Authenticate: Bearer`                        |
| 缺客户端头或来源不在白名单       | 403    | 返回统一外壳                                                    |
| 请求体超过 64 KB                 | 413    | 返回统一外壳                                                    |
| 提交的 `revision` 与当前值不一致 | 409    | 不覆盖，提示刷新后重试                                          |
| 写文件或准备日志流失败           | 500    | 不切换内存配置，返回统一外壳并记录 `gateway.config.writeFailed` |

保存流程：

```mermaid
sequenceDiagram
  participant U as 用户
  participant D as 监控大屏「网关配置」页
  participant G as dev-gateway :8080
  participant F as gateway.config.json

  U->>D: 修改任意标签页并点击「保存并生效」
  D->>G: PUT /_gateway/config<br/>Bearer 令牌 + x-3d-studio-client + revision
  G->>G: 来源守卫 → 验签（若开启）→ zod 校验 → 准备新日志流
  alt 校验失败、revision 不一致或准备失败
    G-->>D: 400 / 409 / 500 统一外壳，旧配置继续生效
  else 通过
    G->>F: 写同目录临时文件，再原子 rename（revision + 1）
    F-->>G: 写入成功
    G->>G: 一次性提交内存配置：路由快照、日志器、访问控制、服务适配
    G-->>D: 200 新配置文档
  end
```

生效语义：

- 内存中保存一份不可变配置快照；每个普通请求或 WebSocket 升级在开始时读取一次当前快照，已在途的请求和已建立的 WebSocket 隧道不受保存影响。
- 路由、服务适配、路由级访问控制（登录校验与允许方法）从下一个请求开始按新快照生效；管理接口的来源白名单与令牌开关从下一个管理请求开始生效（当前保存请求本身不受影响）。
- 日志级别与「写入文件」开关立即切换；单文件上限在下一次写文件时参与轮转，保留天数在保存时触发一次过期清理。
- 先成功写文件并准备好资源，再提交内存配置：任一步失败时旧配置继续服务，返回 500。
- 页面保存会直接修改仓库里的 `apps/backend/dev-gateway/gateway.config.json`，`git diff` 可见；需要恢复默认配置时用 `git restore` 或重启前手工改回。网关成功保存后记录 `gateway.config.updated`（含 `revision`），被拒绝的保存记录 `gateway.config.rejected`（含字段路径与 `requestId`，不记录请求体）。

### 监控大屏实现落位

按仓库「类型进 types、常量进 constant、逻辑进 hooks、组件只做展示」的规范新增：

```text
apps/frontend/monitor-dashboard/src/
  api/gateway-admin-client.ts        管理接口客户端：带 Bearer 令牌与 x-3d-studio-client，401 时刷新令牌后重试一次
  components/GatewayConfigPage.tsx   配置页外壳：顶部版本/保存/重载、四个标签页、内置端点说明
  components/GatewayRoutesTab.tsx    路由处理标签页（路由表与排序）
  components/GatewayRouteFormModal.tsx 路由规则弹窗（含登录校验、允许方法字段联动）
  components/GatewayLoggingTab.tsx   日志记录标签页
  components/GatewayAccessTab.tsx    访问控制标签页（管理接口保护 + 路由访问策略汇总）
  components/GatewayServicesTab.tsx  服务适配标签页（适配器列表与超时）
  components/GatewayServiceFormModal.tsx 适配器新增/编辑弹窗
  hooks/use-gateway-config.ts        加载、草稿、各标签脏标记、保存、409 冲突处理
  constants.ts                       VITE_GATEWAY_ADMIN_BASE_URL、日志级别选项、方法选项、新规则/新适配器默认模板、校验边界
  types/index.ts                     DashboardView 增加 'gateway-config'，转出共享 DTO
```

- 契约类型（`GatewayConfigDocument`、`GatewayRouteRule`、`GatewayLoggingConfig`、`GatewayAccessConfig`、`GatewayServiceAdapter` 等）与边界常量（`GATEWAY_ADMIN_PREFIX`、`GATEWAY_CONFIG_PATH`、最大规则数、名称长度、ID 正则、合法日志级别与 HTTP 方法集合）放到 `packages/shared`，网关与监控大屏共同导入，禁止两端各写一份。
- 令牌复用 `apps/frontend/monitor-dashboard/src/api/token.ts` 的内存 Access Token 与刷新逻辑，与 `monitor-client.ts` 一致；刷新失败按会话过期处理并回到登录面板。
- `DashboardView` 联合类型增加 `'gateway-config'`，头部菜单按 `VITE_GATEWAY_ADMIN_BASE_URL` 是否非空决定是否追加该项；未启用时组件与请求代码不执行。

### 安全与限制

- 配置接口只在本机开发可用：网关仅绑定回环地址，管理接口默认要求合法登录令牌、客户端请求头与白名单来源；生产构建隐藏页面。它不是线上配置中心，也不打算支持多人同时编辑，`revision` 只解决单个开发者多标签页覆盖问题。
- 页面的访问控制设置允许关闭管理接口令牌校验或收紧来源白名单；这类修改会直接影响页面自身可用性，需二次确认，且把当前来源移出白名单或把 `auth` 适配地址改错后，只能手工编辑 `gateway.config.json` 并重启恢复。面向开发机的本地工具接受这一取舍，不做自动兜底绕过。
- 服务适配允许新增和编辑任意 `http://`/`https://` 上游地址，这是「服务适配」的预期能力；管理接口仅允许本机来源与已登录用户调用，不得把网关或配置页暴露到非可信网络。
- 修改 `monitor-dashboard` 规则或删除 `/` 兜底规则可能让页面本身无法访问；页面在保存前提示，恢复方式是编辑 `gateway.config.json` 后重启网关，或 `git restore` 后再重启。
- 本期路由只有 `proxy` 一种处理方式；直接返回固定状态/响应体的 mock 规则、正则路径、请求头改写不在范围内，需要时再扩展契约与处理器。

## 模块位置与目录结构

网关是一个新的后端应用 `apps/backend/dev-gateway`（包名 `@3d-studio/dev-gateway`），使用 Express 5、TypeScript、`pino` 写日志、`zod` 校验配置，约定与 `apps/backend/api` 保持一致。

```text
apps/backend/dev-gateway/
  package.json
  tsconfig.json
  tsconfig.build.json
  vitest.config.ts
  .env.example
  gateway.config.json           默认配置文件：路由、日志、访问控制、服务适配的唯一来源
  src/
    server.ts                     进程入口：加载 .env、监听、信号处理、优雅关闭
    app.ts                        createApp(dependencies)：Express 应用 + HTTP 服务器
    logger.ts                     pino 多路输出（终端 + 文件），支持运行时切换级别与文件流
    monitor/constant.ts           MONITOR_* 环境变量键、应用名默认值与开关取值
    monitor/types.ts              后端监控接入配置类型
    monitor/index.ts              读取监控配置，创建并启动 NodeMonitor
    config/env-config.ts          启动环境变量解析与校验（zod）
    config/gateway-config.ts      配置文件读取、完整校验、revision 校验与原子写回
    config/runtime-config.ts      不可变配置快照与热提交（路由、日志、访问控制、服务适配）
    routes/route-matcher.ts       规则匹配与前缀改写（普通请求与 Upgrade 共用）
    routes/proxy-routes.ts        按当前配置快照构建代理中间件
    routes/admin-route.ts         /_gateway/config 读取与保存
    routes/health-route.ts        /healthz 与 /healthz/upstreams
    routes/index.ts               路由装配
    middleware/route-access.ts    路由级登录校验（Access Token）与允许方法限制
    middleware/admin-guard.ts     管理接口的来源与客户端头校验（读取 access.admin）
    middleware/require-admin-token.ts 管理接口的 Access Token 验签（按开关启用）
    middleware/request-context.ts 请求 ID 分配与传递
    middleware/request-logger.ts  响应结束时写访问日志
    middleware/error-handler.ts   网关自身产生的 JSON 错误
    common/constant.ts            默认值、请求头名称、日志类型、错误文案
    common/daily-log-stream.ts    按类型与 UTC 日期分文件、轮转与过期清理
    types/index.ts                配置、路由条目、依赖注入接口
    types/logging.ts              DailyLogStream 选项与日志类型
  test/
    helpers/stub-upstream.ts      临时端口桩上游与网关启动辅助（含慢速分块、限速读取、字节计数）
    load/
      run.ts                      压测入口：隔离网关子进程、生成夹具、调度 k6 与流式客户端、汇总判定
      instrument.ts               网关子进程预加载：采样 RSS / 堆 / 事件循环延迟
      constant.ts                 压测参数与判定阈值（LOAD_* 常量，经 -e 环境变量传给 k6）
      stream-client.ts            node:http 流式客户端：20 MB 慢速下载 / 限速上传与逐块摘要
      k6/
        baseline.js               5000 VU 保活转发与直连基线、饱和参考
        streaming.js              5000 并发慢响应流
        reload.js                 5000 VU 持续流量 + 配置热更新
        fault.js                  5000 VU 分段故障（挂起 / 断开 / 恢复）
        logging.js                5000 VU 日志落盘开关对比
    routing.test.ts
    headers.test.ts
    errors.test.ts
    health.test.ts
    websocket.test.ts
    config.test.ts                配置文件校验、热替换与四类配置生效语义
    admin-config.test.ts          /_gateway/config 守卫、鉴权、保存、冲突与写失败
    monitor.test.ts               监控开关、事件上报、中间件顺序、错误采集与关闭冲刷
```

`packages/shared` 同时新增网关配置契约：`GatewayConfigDocument`、`GatewayRouteRule`、`GatewayProxyHandler`、`GatewayLoggingConfig`、`GatewayAccessConfig`、`GatewayServiceAdapter` 等类型，与 `GATEWAY_ADMIN_PREFIX`、`GATEWAY_CONFIG_PATH`、规则数量/名称长度/ID 正则、合法日志级别与 HTTP 方法集合等边界常量，网关与监控大屏都从共享包导入。

需要遵守的仓库规范：常量放在 `common/constant.ts`，接口放在 `types/`，测试只放在 `test/`（允许 `test/helpers/`），路由定义除装配外不含业务逻辑。`createApp` 以启动环境变量、已加载的配置和 logger 等作为依赖入参，便于测试注入临时端口上的桩服务与静默日志器。

依赖选择：Express 负责请求生命周期（路由匹配、中间件、访问日志、错误格式化）；转发与 WebSocket 升级由 `http-proxy-middleware`（4.x）处理，该库与 Express 5 的挂载、超时与 `upgrade` 语义在 `routing.test.ts`、`websocket.test.ts` 中验证；管理接口与路由级登录校验复用 `@3d-studio/auth-jwt`；后端监控接入复用 `@3d-studio/monitor-node`（`workspace:*`，与业务 API、认证服务同一套 SDK 与 `MONITOR_*` 环境变量约定）。

## 配置与启动

启动只从环境变量读取进程级参数，其余运行配置全部来自 `gateway.config.json`。环境变量在启动时读取一次、经 `zod` 校验后转成强类型对象；读取顺序与其他服务一致：先由 `process.loadEnvFile` 依次加载 cwd 下的 `.env.local`、`.env`（已存在于进程环境中的变量不被覆盖），再做校验。下表为变量缺省时的默认值。

| 变量                      | 默认值                  | 说明                                                                            |
| ------------------------- | ----------------------- | ------------------------------------------------------------------------------- |
| `NODE_ENV`                | `development`           | `development` 时终端日志走 pino-pretty，否则输出单行 JSON                       |
| `GATEWAY_HOST`            | `127.0.0.1`             | 绑定地址，仅限回环地址                                                          |
| `GATEWAY_PORT`            | `8080`                  | 监听端口                                                                        |
| `GATEWAY_CONFIG_FILE`     | `./gateway.config.json` | 配置文件位置，相对 cwd 解析为绝对路径                                           |
| `GATEWAY_LOG_DIR`         | `./logs`                | 文件日志根目录，相对 cwd 解析为绝对路径；页面只读展示                           |
| `MONITOR_NODE_ENABLED`    | `false`                 | 是否启用后端监控；`1`、`true`、`yes`、`on` 视为开启，默认关闭避免本地开发刷噪声 |
| `MONITOR_API_BASE_URL`    | `http://127.0.0.1:4010` | monitor-api 直连地址，SDK 上报 `<baseUrl>/api/v1/events`；禁止填网关自身地址    |
| `MONITOR_APP_NAME`        | `3d-studio-dev-gateway` | 上报事件的应用名                                                                |
| `MONITOR_APP_ID`          | `3d-studio-dev-gateway` | 上报事件的应用 ID                                                               |
| `MONITOR_ENVIRONMENT`     | 同 `NODE_ENV`           | 上报事件的环境标识                                                              |
| `MONITOR_RELEASE`         | 空                      | 可选发布版本，随事件上报                                                        |
| `MONITOR_SLOW_REQUEST_MS` | `1000`                  | 慢请求阈值（毫秒），超过后额外上报一条 `performance` 事件；必须为正数           |

一个最小可用的 `.env` 示例（全部留空也能跑，默认值已覆盖常见情况；监控默认关闭）：

```dotenv
# apps/backend/dev-gateway/.env
GATEWAY_PORT=8080
GATEWAY_CONFIG_FILE=./gateway.config.json
GATEWAY_LOG_DIR=./logs

# 可选：开启后端监控，上报到 monitor-api 直连地址（不要填 http://localhost:8080）
MONITOR_NODE_ENABLED=false
MONITOR_API_BASE_URL=http://127.0.0.1:4010
MONITOR_APP_NAME=3d-studio-dev-gateway
MONITOR_APP_ID=3d-studio-dev-gateway
```

校验规则：

- `GATEWAY_HOST` 只能是回环地址（`127.0.0.1`、`::1`、`localhost`）；`GATEWAY_PORT` 为 1–65535 的整数。
- 未识别的 `GATEWAY_*` 变量直接拒绝而不是忽略，让拼写错误在启动时暴露。其他前缀的环境变量不受影响（同一 shell 中还运行着其他服务）。
- `MONITOR_*` 不写入 `gateway.config.json`，也不在「网关配置」页面展示或热更新；它们与业务 API、认证服务一致，由 `src/monitor/index.ts` 在启动时读取一次，修改后需重启网关。配置校验器只校验 `GATEWAY_*`，不拦截这组变量。
- `MONITOR_NODE_ENABLED=true` 且 `MONITOR_API_BASE_URL` 指向网关自身监听地址（`GATEWAY_HOST:GATEWAY_PORT` 或 `localhost:<GATEWAY_PORT>`）时启动失败并提示改为 monitor-api 直连地址：否则每次上报都会被网关再转发一次并产生新事件，形成自环放大。
- `MONITOR_SLOW_REQUEST_MS` 必须是正整数；非法值启动失败并报出变量名，不静默回退到默认值（与业务 API、认证服务的静默回退不同，网关按仓库「不做兜底」的约定显式失败）。
- 路径类配置（`GATEWAY_LOG_DIR`、`GATEWAY_CONFIG_FILE`）相对 cwd 解析为绝对路径，与其他服务一致。
- `GATEWAY_CONFIG_FILE` 指向的文件必须存在且通过「配置模型与默认 `gateway.config.json`」列出的全部校验；缺失或非法时启动失败，不回退到代码内置默认值。上游地址、超时、日志级别、访问控制与路由都从该文件读取，不再使用对应的环境变量；管理接口验签所用的 JWKS 地址由 `auth` 适配器的 `baseUrl` 与 `AUTH_JWKS_PATH` 拼出。
- 修改 `GATEWAY_PORT` 后，要同步确认 `access.admin.allowedOrigins` 包含新的管理页来源，否则管理接口会以 403 拒绝浏览器请求。

集成改动点：新变量加入 `turbo.json` 的 `globalEnv` 列表；根 `.env.example` 增加网关段落（并注明监控变量段对 dev-gateway 同样适用，应用名由各服务自己的 `.env` 覆盖）；新增 `apps/backend/dev-gateway/.env.example`；通过现有 `apps/backend/*` 匹配自动纳入 workspace。`pnpm dev`（Turbo）会与其他常驻任务一起启动网关；网关启动后立即可服务，上游按请求惰性连接，因此不要求固定的启动顺序。

单独启动网关：

```bash
pnpm --filter @3d-studio/dev-gateway dev
```

启动与关闭约定：

- 监听成功后记录 `gateway.server.started`，字段包含 host、port 与各上游名称。
- 收到 `SIGINT` / `SIGTERM` 后停止接收新连接，等待在途请求结束；超过 10 秒仍有连接未结束时强制退出并记录 `gateway.shutdown.forced`。正常退出码为 0，强制退出为 1，与其他服务一致。
- 关闭开始时调用 `backendMonitor?.stop()`，尽量发出队列中剩余事件；上报失败不影响退出流程，也不延长 10 秒强退时限。
- HTTP 服务器设置 `keepAliveTimeout` 5 秒，`requestTimeout` 不短于 `services.upstreamTimeoutMs`，避免长连接与大资源上传被网关提前切断。

## 代理契约

### 请求头与响应头

| 请求头或响应头                                                                                            | 行为                                                                                |
| --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| `Authorization`、`Cookie`、`Origin`、`x-3d-studio-client`                                                 | 双向逐字节透传，不改写、不记录                                                      |
| `x-request-id`                                                                                            | 缺失或不符合 `^[A-Za-z0-9_-]{8,64}$` 时由网关生成；转发给上游，并在网关响应头中返回 |
| `X-Forwarded-For`                                                                                         | 用直连对端地址覆盖，丢弃客户端自带的值                                              |
| `X-Forwarded-Proto`、`X-Forwarded-Host`                                                                   | 由网关按网关侧请求设置，丢弃客户端自带的值                                          |
| `Host`                                                                                                    | 改写为上游主机名（`changeOrigin`），原始主机保存在 `X-Forwarded-Host`               |
| `Set-Cookie`、`Location`、`ETag`、`Content-Range`                                                         | 原样透传，不改写 Cookie 的 Domain 或 Path                                           |
| 逐跳头（`Connection`、`Keep-Alive`、`Proxy-Connection`、`TE`、`Trailer`、`Transfer-Encoding`、`Upgrade`） | 不转发；仅 WebSocket 升级握手时放行 `Upgrade` 与 `Connection`                       |
| CORS 响应头                                                                                               | 既不添加也不删除，CORS 决策仍只由上游服务给出                                       |

具体到一次转发，客户端发的是：

```text
GET /api/v1/projects HTTP/1.1
Host: localhost:8080
Origin: http://localhost:8080
x-3d-studio-client: 1
X-Forwarded-For: 203.0.113.9        ← 客户端伪造的，会被丢弃
```

上游收到的是：

```text
GET /api/v1/projects HTTP/1.1
Host: 127.0.0.1:4000
Origin: http://localhost:8080
x-3d-studio-client: 1
X-Forwarded-For: 127.0.0.1
X-Forwarded-Host: localhost:8080
X-Forwarded-Proto: http
```

由于 `Origin` 被保留，认证服务与各 API 的 Origin 白名单以及刷新/登出的 Origin 守卫继续生效，白名单中需包含 `http://localhost:8080`。浏览器伪造的 `X-Forwarded-For` 不会影响服务：开发期各服务的 `TRUST_PROXY_HOPS` 保持 `0`，网关位于回环地址，限流按回环对端计数，对单开发者机器可以接受。只有在网关是该服务唯一网络入口时，把 `TRUST_PROXY_HOPS` 提到 `1` 才成立。

### 请求体与响应体：流式转发

网关不注册任何请求体解析中间件，也不缓冲载荷，而是流式转发请求体和响应体：请求体边收边转给上游，响应体边收边回给客户端。因此不超过业务 API 自身上限的资源上传、监控 SDK 的 `sendBeacon` 载荷以及 OpenAPI 响应都与直连上游表现一致。体积限制、Content-Type 校验与参数校验错误都由上游产生并原样透传，包括 `400` 与 `413`。网关不拦截 `Expect: 100-continue`，也不主动解压或重新压缩响应：客户端的 `Accept-Encoding` 直达上游，上游选择的编码方式原样传回。

实现时必须守住下面三条，否则会退化成缓冲或误断流：

1. **不挂任何请求体解析中间件**（`express.json` 等），也不使用 `http-proxy-middleware` 的 `fixRequestBody`；它们会先读走或整体缓冲请求体。
2. **明确超时语义**：`services.upstreamTimeoutMs` 约束的是等待上游响应的时长，不能把仍在持续传输的慢速上传、大文件下载按整个请求存活时间切断；用挂起与慢速传输两类桩上游用例确认。
3. **访问日志异步写盘**：日志不得在请求路径上同步写文件，否则高频请求时会阻塞事件循环。

### 错误与超时

网关自身产生的错误沿用 `packages/shared` 的统一响应外壳 `ApiResponse` / `ApiErrorBody`（`{ data, msg, code }`，`code` 为 HTTP 状态码），与业务 API、认证服务、监控 API 的非 2xx 响应结构一致：

```mermaid
flowchart LR
  E["网关要返回错误"] --> K{"是什么情况？"}
  K -->|"没有启用的规则匹配请求"| N["404 · 未找到匹配的路由 · gateway.route.notFound"]
  K -->|"路由要求网关先验令牌，但令牌缺失或无效"| U["401 · 未登录或登录状态已失效 · gateway.route.unauthorized"]
  K -->|"请求方法不在该路由的允许列表"| M["405 · 请求方法不被允许 · gateway.route.methodNotAllowed"]
  K -->|"上游拒绝连接或提前重置"| B["502 · 上游服务不可达 · gateway.upstream.unavailable"]
  K -->|"上游超过超时未响应"| C["504 · 上游服务响应超时 · gateway.upstream.timeout"]
  K -->|"响应头已发出后出错"| D["无法再改状态码，直接断开连接 · gateway.upstream.aborted"]
```

客户端看到的样子（以业务 API 没启动为例，`requestId` 与响应头 `x-request-id` 是同一个值）：

```text
HTTP/1.1 502 Bad Gateway
x-request-id: 6f1c2a9e-3b1f-4a54-9a6e-2f0d1c9b7e11
{"data":{"requestId":"6f1c2a9e-3b1f-4a54-9a6e-2f0d1c9b7e11"},"msg":"上游服务不可达","code":502}
```

| 情况                                         | 状态码   | `msg`                    | 网关日志事件                     |
| -------------------------------------------- | -------- | ------------------------ | -------------------------------- |
| 没有启用的路由规则匹配请求路径               | 404      | `未找到匹配的路由`       | `gateway.route.notFound`         |
| 路由要求网关先验令牌，但令牌缺失或无效       | 401      | `未登录或登录状态已失效` | `gateway.route.unauthorized`     |
| 请求方法不在该路由的允许列表                 | 405      | `请求方法不被允许`       | `gateway.route.methodNotAllowed` |
| 上游拒绝连接或在响应头之前重置连接           | 502      | `上游服务不可达`         | `gateway.upstream.unavailable`   |
| 上游在 `services.upstreamTimeoutMs` 内未响应 | 504      | `上游服务响应超时`       | `gateway.upstream.timeout`       |
| 响应头已发出后发生套接字错误                 | 直接断连 | —                        | `gateway.upstream.aborted`       |

- 网关不引入额外的字符串错误码：与仓库现有契约一致，原因由 HTTP 状态码区分，细节由日志事件与 `requestId` 定位。401 响应额外带 `WWW-Authenticate: Bearer`，405 响应额外带 `Allow` 响应头。
- 上游返回的 4xx/5xx（`401`、`403`、`404`、`413`、`429` 等）原样转发，网关不改写其响应体。例如 Vite 资源不存在、业务 API 项目不存在时，客户端拿到的就是上游自己的 404。
- 网关从不重试。业务端点包含非幂等的 `POST`，在开发代理上做透明重试会重复写入。
- 每次超时或不可达都以 `warn` 级别记录方法、路径、上游名称、`requestId` 与 Node 错误码；网关只决定自己产生的错误。

### WebSocket 升级

Vite HMR 套接字走的是 HTTP `Upgrade`，不经过普通请求链路，单独挂在 HTTP 服务器上处理：

```mermaid
flowchart TD
  S["收到 Upgrade 请求"] --> H{"路径为 /healthz 或 /_gateway 及其子路径？"}
  H -->|"是"| X["直接销毁套接字，不写 HTTP 响应"]
  H -->|"否"| M{"按当前路由表顺序匹配到启用的规则？"}
  M -->|"没有"| X
  M -->|"有，但 websocket 为 false"| X
  M -->|"有，且 websocket 为 true"| R["按 stripPrefix 改写路径后转发到规则的上游"]
```

- 升级请求与普通请求共用同一张路由表与匹配器，但只接受 `handler.websocket: true` 的规则；不满足（包括没有匹配规则）时直接销毁套接字，不写 HTTP 响应，也不交给普通 404 链路。
- 默认表中 `/api/v1/**` 的认证、监控、业务规则 `websocket` 均为 `false`，因此这些路径的升级请求一律被拒绝；`/monitor/**` 与 `/` 的规则开启升级，分别转给大屏与工作区 Vite。
- 路由配置保存后，新建立的升级请求按新快照匹配；已经建立的 WebSocket 隧道不因保存而中断。
- `upgrade` 处理器挂在 `createApp` 返回的 HTTP 服务器上，而不是 Express 应用上。

## 健康检查

```mermaid
flowchart LR
  Q["GET /healthz/upstreams"] --> G["dev-gateway 并发探测<br/>单个上游最多 1 s"]
  G --> A["认证服务 /health"]
  G --> P["业务 API /api/v1/health"]
  G --> M["监控 API /api/v1/health"]
  G --> W["工作区 Vite /"]
  G --> D["监控大屏 Vite /"]
  A --> R["全部 2xx 返回 200；任意一个失败返回 503<br/>data.upstreams 逐条列出结果"]
  P --> R
  M --> R
  W --> R
  D --> R
```

- `GET /healthz`：网关进程能处理请求时返回统一外壳，`code` 为 200，不访问任何上游。

  ```json
  {
    "data": { "status": "ok", "version": "0.1.0", "uptimeSeconds": 12 },
    "msg": "操作成功",
    "code": 200
  }
  ```

- `GET /healthz/upstreams`：用 `services.healthTimeoutMs` 并发探测 `services.adapters` 中配置的全部适配器，路径取各适配器自己的 `healthPath`；默认适配器如下：

  | 上游               | 探测路径         | 期望            |
  | ------------------ | ---------------- | --------------- |
  | 认证服务           | `/health`        | 2xx             |
  | 业务 API           | `/api/v1/health` | 2xx             |
  | 监控 API           | `/api/v1/health` | 2xx             |
  | 工作区开发服务器   | `/`              | 2xx（200 HTML） |
  | 监控大屏开发服务器 | `/`              | 2xx（200 HTML） |

  所有探测均在超时内返回 2xx 时 `code` 为 200，否则为 503；响应体沿用 `data`/`msg`/`code` 外壳，`data.upstreams` 为每个上游一条记录：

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

  探测失败只如实上报，不会抛成 502，也不影响 `/healthz`。响应不包含上游响应内容，不是负载均衡器的健康检查。在配置页新增或修改适配器后，下一次调用 `/healthz/upstreams` 即按新的适配器列表、`healthPath` 与 `services.healthTimeoutMs` 探测。

## 可观测性

- **请求 ID**：调用方未提供合法 ID 时生成 UUID，写入 `x-request-id` 头并传给上游，同时带回网关错误响应。合法入站 ID（如 `req-20261231-001`）原样沿用；不合法（如 `abc`）会被替换。认证服务与业务 API 复用合法的入站请求 ID，因此一个 ID 可把网关访问日志与它们的日志串起来。监控 API 目前总是自己新建 ID、不复用入站请求头；要与监控日志关联，需要后续修改 `apps/backend/monitor-api`。
- **访问日志**：每个完成的请求一条结构化记录，例如：

  ```json
  {
    "time": "2026-12-31T06:12:00.123Z",
    "level": 30,
    "logType": "access",
    "requestId": "req-20261231-001",
    "method": "GET",
    "path": "/api/v1/projects",
    "status": 200,
    "durationMs": 12,
    "upstream": "businessApi",
    "outcome": "proxied"
  }
  ```

  字段含义：`logType` 固定为 `access`；`path` 不含查询串；`upstream` 为路由命中的上游名称（`web`、`monitorDashboard`、`auth`、`businessApi`、`monitorApi`），网关自己处理的请求（健康检查、管理接口、未命中路由的 404）为 `null`；`outcome` 为 `proxied`（上游已响应，含原样透传的 4xx/5xx）、`timeout`、`unavailable`、`aborted`、`local`（网关自身响应）之一。健康检查与管理接口路径（`/healthz`、`/_gateway` 前缀）降为 `debug` 级别，避免轮询与配置操作污染访问日志，规则与其他服务的健康检查一致。

  日志输出到 stdout；`logging.toFile` 开启时按 `logType`（`app`、`access`、`error`）写入 `GATEWAY_LOG_DIR/<type>/<type>-YYYY-MM-DD[.n].log`，单文件上限与保留天数按配置中的 `logging.maxFileBytes`、`logging.retentionDays` 轮转和清理，与 `docs/operations.md` 一致；日志级别由 `logging.level` 决定，可在配置页热切换。

- **脱敏**：`authorization`、`cookie`、`set-cookie`、`proxy-authorization` 由 pino 配置脱敏。请求体与响应体永不记录，logger 也拿不到原始请求头对象；路径中的查询串不进入日志。
- **配置变更**：`gateway.config.updated`（`info`，含 `revision` 与摘要）记录每次成功保存；`gateway.config.rejected`（`warn`，含 `requestId` 与校验失败的字段路径）记录被拒绝的保存；`gateway.config.writeFailed`（`error`）记录写文件或准备日志流失败。以上日志均不记录请求体与令牌。路由级登录校验失败返回 401 时记录 `gateway.route.unauthorized`（`warn`，含 `requestId`、路由 `id`，不记录令牌）；方法不允许返回 405 时记录 `gateway.route.methodNotAllowed`；配置变更日志的级别受新配置的 `logging.level` 影响。
- **上游故障**：以 `warn` 级别记录方法、路径、上游名称、`requestId` 与 Node 错误码，不记录载荷；5xx 访问日志额外写入 `error` 类型日志，与其他服务一致。

### 后端监控（@3d-studio/monitor-node）

网关与业务 API、认证服务使用同一个 `NodeMonitor` SDK 上报到监控 API，不额外实现监控协议；它补充的是“按应用聚合的请求耗时、错误与进程资源”，与 pino 本地日志并行，互不替代。

- **装配位置**：`server.ts` 调用 `createBackendMonitor(loadBackendMonitorConfig(config.nodeEnv))` 得到 `backendMonitor`，作为依赖传入 `createApp`，并在 `SIGINT` / `SIGTERM` 的关闭流程中调用 `stop()`。`src/monitor/constant.ts`、`types.ts`、`index.ts` 的结构与 `apps/backend/api/src/monitor/` 保持一致（`MONITOR_*` 键、真值集合、默认应用名改为 `3d-studio-dev-gateway`、慢请求阈值默认 1000 ms）。
- **中间件顺序**（顺序决定采集是否正确，不能随意挪动）：

  ```text
  1. createRequestContext()          分配/沿用 x-request-id
  2. createRequestLogger(logger)     请求结束时写访问日志
  3. backendMonitor.requestMiddleware()  监听 finish，记录最终状态码与完整耗时
  4. /_gateway 上的 express.json     只对管理接口解析请求体，转发链路保持流式
  5. 内置端点、管理接口、按配置构建的代理路由
  6. backendMonitor.errorMiddleware()   采集未预期异常后继续 next(error)
  7. createErrorHandler(logger)      输出网关统一错误外壳
  ```

  `requestMiddleware()` 必须早于路由与代理注册，才能在 `finish` 时拿到最终状态码（含上游返回的 4xx/5xx、网关自己返回的 401/404/405/502/504）和完整耗时；`errorMiddleware()` 必须在网关自己的 `error-handler` 之前，才能采集到异常堆栈，同时不改变响应格式。

- **上报什么**：

  | 事件分类                       | 触发                                                                               | 主要字段                                                                                        |
  | ------------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
  | `api`（`source: backend`）     | 每个请求完成时（含转发请求、健康检查、管理接口、网关自身错误响应）                 | `method`、`statusCode`、`success`（`< 400` 为 true）、`durationMs`、`page.path`、应用与环境信息 |
  | `performance` · `slow-request` | 请求耗时 ≥ `MONITOR_SLOW_REQUEST_MS`                                               | `metric: slow-request`、`durationMs`、`page.path`                                               |
  | `performance` · 进程指标       | 每 60 秒（SDK 默认采集间隔）                                                       | `memory-rss`（bytes）、`cpu-user`（ms）                                                         |
  | `js-error`                     | `uncaughtException`、`unhandledRejection`，以及进入 `errorMiddleware` 的未预期异常 | `error.name`、`error.message`、截断后的 `stack`、`page.path`                                    |

  事件的 `app` / `appId` 取 `MONITOR_APP_NAME` / `MONITOR_APP_ID`（默认 `3d-studio-dev-gateway`），`environment` 取 `MONITOR_ENVIRONMENT`（默认 `NODE_ENV`），`release` 取 `MONITOR_RELEASE`（可选）。`page.path` 由 SDK 从请求路径归一化：去掉查询串、截断 256 字符；网关的路由匹配发生在 `app.use` 代理层，没有 Express 路由模板可用，因此上报的是实际请求路径（如 `/api/v1/projects/42`），不会聚合成 `/api/v1/projects/:id`。

- **采集边界**：

  - 上游 502/504 与响应头发出后的 `aborted` 是转发链路的已知失败结果，不进入 `errorMiddleware`，只由 `requestMiddleware` 记为 `api` 事件（`statusCode` 502/504、`success: false`）并写入访问日志；只有网关自身代码抛出的未预期异常才上报为 `js-error`，避免把上游宕机误记成网关异常。
  - SDK 的请求中间件只读取方法、路径与状态码，不接触请求头、查询串、请求体与响应体；网关也不得把 `Authorization`、`Cookie`、令牌或请求体传给 `captureError`。因此监控事件中不会出现凭据内容。
  - 健康检查与管理接口的请求同样会计入 `api` 事件；是否上报只由总开关 `MONITOR_NODE_ENABLED` 控制，不按路径例外（与业务 API、认证服务一致）。

- **上报链路与自环保护**：SDK 直接把批量事件 `POST` 到 `MONITOR_API_BASE_URL + /api/v1/events`，**不经过网关自身**。默认批次 20 条、每 10 秒定时冲刷（达到批大小立即冲刷），队列上限 200 条，满了丢弃最旧事件；非 2xx 或网络失败时把本批回填队首，下个周期重试，失败不抛出到业务链路。若把 `MONITOR_API_BASE_URL` 误填成 `http://localhost:8080`，每次上报都会变成一次网关请求并再生成一条 `api` 事件，形成自环放大；因此启动校验会直接拒绝这种配置。
- **与容量和压测的关系**：监控 API 的事件上报默认限流为每个「IP + 应用」每 60 秒 120 次请求、单批最多 100 条事件；网关在 5000 req/s 下每秒会产生 5000 条 `api` 事件，SDK 队列（200 条）会持续丢弃旧事件并触发 429。这是有界且不阻塞转发的预期行为，但也意味着**压测与高流量观察时必须关闭监控**（`MONITOR_NODE_ENABLED=false`），监控只用于本地常规开发流量下的观察与功能验证；压测章节的所有场景均在该开关关闭时执行。
- **已知限制**：`MonitorEvent` 目前没有 `requestId` 字段，监控事件与访问日志只能靠时间、路径、状态码关联，不能按 `x-request-id` 精确串联；`apps/backend/api`、`apps/backend/auth` 与网关三处 `src/monitor` 装配代码目前是重复实现，后续可抽到共享包，不在本期范围。

## 测试与验收

测试夹具 `test/helpers/stub-upstream.ts` 用 `node:http` 在临时端口（`listen(0)`）启动桩上游，记录收到的请求（方法、原始 URL、请求头、请求体字节数），并可切换为正常响应、固定状态码、挂起不响应、立即断开四种行为；另提供 `startGateway(overrides)` 以静默日志器和缩短的超时（如 200 ms）构建网关，并为每个用例在临时目录写入独立的 `gateway.config.json` 与日志目录，避免相互影响。管理接口用例的令牌由测试夹具用临时 RSA 密钥签发，JWKS 由桩认证服务提供；WebSocket 用例用原始 TCP 客户端连接 `createApp` 返回的服务器。

必须覆盖的用例：

1. 路由表每一行都到达预期上游；`/api/v1/events` 与 `/api/v1/aggregate` 不会到达业务 API；`/api/v1/authorize` 到达业务 API 而不是认证服务；查询串原样到达上游。
2. 格式错误的 `*_URL`、未知的 `GATEWAY_*` 变量都会使配置校验失败，不做静默回退。
3. 带 `Path=/api/v1/auth` 的 `Set-Cookie` 双向保留；`Authorization`、`Origin`、`x-3d-studio-client` 原样到达；`OPTIONS` 预检请求被转发而非由网关应答。
4. 客户端自带的 `X-Forwarded-For`、`X-Forwarded-Host` 不会到达上游，网关设置的值会到达；`Host` 被改写为上游主机名。
5. 缺失的 `x-request-id` 被生成并回显；合法的入站 ID 被保留；非法的被替换。
6. 上游停止时返回 502 外壳，上游挂起时返回 504 外壳，两者都带匹配的 `requestId`，响应头中也有同一 ID；响应头提交后再出错不会导致进程崩溃，只记录 `aborted`。
7. 超过桩上游小上限的请求体由桩上游返回它自己的 413，证明请求体是流式转发而不是被网关截断；慢速持续传输的用例不被超时误断。
8. `/monitor/assets/x.js` 到达大屏上游时路径为 `/assets/x.js`，`/api/v1/**` 的升级请求被拒绝；`/monitor/` 与 `/` 的升级请求分别到达两个前端桩。
9. 上游全部缺失时 `/healthz` 仍成功；停掉单个上游时 `/healthz/upstreams` 报出一条不可达并返回 503，其余上游仍被独立探测。
10. 配置文件校验失败：文件缺失、JSON 非法、路由路径含查询串或保留路径、重复 id、超过 50 条、全部路由停用、非法 `stripPrefix`、路由引用不存在的适配器、删除 `auth` 适配器或删除被引用适配器、日志级别/保留天数非法、管理来源非法或重复、适配器 `baseUrl`/`healthPath`/超时非法，都会使启动失败并报出字段路径，不回退到内置默认值。
11. 匹配与改写：按顺序首个启用规则生效，停用规则被跳过；`prefix` 按路径段边界、`exact` 只匹配自身；`stripPrefix` 对 `/monitor`、`/monitor/`、`/monitor/a` 分别得到 `/`、`/`、`/a` 且保留查询串；删除 `/` 兜底规则后未命中请求返回 404 统一外壳并带 `requestId`。
12. 路由配置热生效：`PUT /_gateway/config` 修改目标上游、停用规则、调整顺序或修改允许方法后，下一次请求立即按新配置匹配，无需重启；违规方法返回 405 且带 `Allow`；文件内容更新且 `revision` 加 1；重启网关后仍按保存后的配置服务；保存前已在途的请求不受影响。
13. 日志配置热生效：把 `logging.level` 改为 `debug` / `silent` 后后续日志立即按新级别输出；关闭 `toFile` 后不再写文件、重新开启后恢复写入；用较小的 `maxFileBytes` 验证下一次写入触发轮转；缩短 `retentionDays` 后保存触发过期文件清理。
14. 访问控制生效：管理接口 `requireAccessToken: false` 时无令牌但带合法头与来源的请求可通过；`allowedOrigins` 移除某来源后带该 `Origin` 的请求返回 403；路由 `requireAuth: true` 时缺失/无效令牌返回 401、有效令牌放行且 `Authorization` 原样到上游、上游自身 401 仍可发生；`allowedMethods` 非空时违规方法在网关返回 405，列有 `OPTIONS` 时预检照常转发。
15. 服务适配生效：把某适配器 `baseUrl` 改为另一桩上游端口后下一次请求到达新上游；新增适配器并新增引用它的路由后请求可达，未引用后可删除；删除被引用适配器或 `auth` 适配器被拒绝；修改 `healthPath` 与 `healthTimeoutMs` 后 `/healthz/upstreams` 按新设置探测；修改 `upstreamTimeoutMs` 后挂起上游的 504 触发时间随之变化。
16. 管理接口拒绝路径：提交旧 `revision` 返回 409；非法字段返回 400 且 `data.details` 指向具体字段（含四类配置路径），旧配置与文件不变；缺少或过期的 Access Token 返回 401；缺少 `x-3d-studio-client`、带非白名单 `Origin` 或跨源 `OPTIONS` 预检返回 403；请求体超过 64 KB 返回 413；模拟写文件失败返回 500 且内存中旧配置继续生效。
17. 升级请求按配置匹配：规则 `websocket: false` 或未匹配时销毁套接字；把某前缀规则的 `websocket` 改为 `true` 并保存后，新升级请求被转发到对应适配器；`/healthz`、`/_gateway` 的升级请求始终被销毁；`websocket: true` 同时 `requireAuth: true` 或允许方法排除 `GET` 在保存时被 400 拒绝。
18. 监控接入：`MONITOR_NODE_ENABLED=false`（默认）时不创建监控实例、不发出任何上报请求；开启后经网关的请求完成时向桩监控 API 发出 `api` 事件，状态码、耗时与去查询串的 `page.path` 正确，阈值内不产生 `slow-request`、超阈值产生；上游 502/504 只产生 `api` 事件（`success: false`）而不产生 `js-error`；代理层抛出的未预期异常经 `errorMiddleware` 上报 `js-error` 且仍返回统一外壳；`stop()` 后队列中剩余事件被冲刷；`MONITOR_API_BASE_URL` 指向网关自身或 `MONITOR_SLOW_REQUEST_MS` 非正数时启动失败。

对运行中的工作区做手工验收：

```text
1. pnpm dev                         网关监听 127.0.0.1:8080
2. 打开 http://localhost:8080/ 与 http://localhost:8080/monitor/ -> 页面正常加载，HMR 生效
3. 通过 http://localhost:8080 登录 -> Set-Cookie 的 Path=/api/v1/auth
4. 不带令牌 GET /api/v1/projects -> 401 由业务 API 产生
5. POST /api/v1/events -> 由监控 API 处理
6. 停掉业务 API 后 GET /api/v1/projects -> 502 统一外壳，msg 为「上游服务不可达」并带 requestId；
   日志事件为 gateway.upstream.unavailable；重启业务 API 后同一请求恢复成功，无需重启网关
7. 经网关上传 20 MB GLB 资源，进程内存保持平稳
8. 在网关日志中检索令牌、Cookie 与请求头值 -> 均不存在
9. 打开 http://localhost:8080/monitor/ 并登录，进入「网关配置」：在「路由处理」新增规则、停用/启用、上移下移，在「日志记录」改级别或落盘开关，在「访问控制」改管理接口设置或路由登录校验，在「服务适配」修改适配器地址或超时；一次保存后对应行为立即变化，页面显示新 revision；刷新页面与重启网关后配置仍在；四类非法字段在弹窗和服务端均被拒绝并定位到字段
10. 「路由处理」中给某条路由开启「网关先验令牌」并保存 -> 不带 Authorization 请求该路由返回网关 401，带有效令牌放行；关闭「允许的方法」中的某方法并保存 -> 对应请求返回网关 405 且带 Allow 头
11. 「日志记录」把级别改为 debug 或关闭写入文件 -> 日志输出立即变化，重新开启后继续写文件；「服务适配」把某适配器指向桩端口 -> 下一次请求到达新地址，`/healthz/upstreams` 显示新的探测结果
12. 在另一标签页修改并保存后，回到前一标签页保存 -> 返回 409 并提示重新加载，不覆盖新配置
13. 未登录或令牌失效时保存 -> 返回 401 并回到登录；把 `monitor-dashboard` 规则的「去掉匹配前缀」关闭后保存 -> 出现二次确认，确认后页面无法打开，按 `gateway.config.json` 手工改回并重启网关可恢复
14. 在「访问控制」关闭管理接口登录令牌或移除当前来源前 -> 出现二次确认；确认保存后当前页面再保存会被 403/401 拒绝，按 `gateway.config.json` 改回并重启网关可恢复
15. 在 .env 中设置 MONITOR_NODE_ENABLED=true、MONITOR_API_BASE_URL=http://127.0.0.1:4010 后重启网关，访问页面与一次 502 接口 -> 监控大屏中可查到应用 3d-studio-dev-gateway 的 api 事件与进程指标（memory-rss / cpu-user），502 只记为失败请求而非 js-error；关闭开关并重启后不再产生新事件；网关日志中检索不到令牌、Cookie 与请求头；把 MONITOR_API_BASE_URL 改成 http://localhost:8080 后启动被拒绝
```

功能验收通过后，按下一节执行 5000 并发压测。

## 压测

功能验收只说明“转发正确”，压测回答另一组问题：**5000 并发**下网关能否稳定转发、多一跳代理增加多少延迟、20 MB 上传下载是否仍流式不爆内存、高频请求时日志会不会阻塞事件循环、持续流量中保存配置或上游故障会不会导致请求失败。全部在本机回环地址 + 桩上游上执行，不经过真实业务服务，也不占用 8080 端口。

### 目标口径与工具

- **并发口径**：5000 指的是 5000 个同时存活的 k6 虚拟用户（VU），每个 VU 复用一条 keep-alive 连接，构成 5000 条并发连接；默认每个 VU 每次请求后间隔 `LOAD_THINK_TIME_MS = 1000`，即约 5000 req/s 的稳定负载。另有一段无间隔的饱和参考，只记录容量与延迟曲线，不作为通过门槛。
- **发压器用 k6**：单进程即可驱动 5000 VU，内置 `ramping-vus`、开放/闭环控制与阈值判定。不选 autocannon 单进程，因为 5000 并发下 Node 发压器自身先成为瓶颈；也不自写并压客户端，避免引入测量误差。k6 是本地开发机前置工具，不加入 `package.json` 依赖、不影响 pnpm workspace。
  - Windows：`winget install k6.k6`；macOS：`brew install k6`；Linux：官方仓库或二进制包。安装后 `k6 version` 确认可用。
- **流式场景用 Node 原生客户端**：k6 会把响应体整体读入 JS 内存，无法证明网关逐块流式转发；S2a 与 S3 使用 `node:http` 流式收发并逐块计算 sha256，不持有完整载荷。高并发 HTTP 场景（S1、S2b、S4、S5、S6）统一由 k6 发压。
- **落位与隔离**：`test/load/` 下脚本由 `pnpm --filter @3d-studio/dev-gateway loadtest [场景]` 启动（`package.json` 增加 `loadtest` 脚本 `node --import tsx test/load/run.ts`，不纳入 `pnpm test`）。`run.ts` 把网关起为随机端口子进程，在临时目录生成测试用 `gateway.config.json`、日志目录，以及 20 MB 上传夹具（`test/load/.tmp/`，加入 `.gitignore`）；桩上游同样在随机端口。仓库里的 `gateway.config.json`、默认日志目录、8080 端口都不被触碰。网关代码不感知压测，采样由 `--import test/load/instrument.ts` 预加载完成。压测子进程统一以 `MONITOR_NODE_ENABLED=false` 启动（事件上报会与 5000 req/s 争抢 CPU 并触发监控 API 限流），监控上报只在功能验收第 15 步的低流量冒烟中验证。
- **机器准备**：5000 VU 需要足够的文件描述符与空闲内存（每个 VU 有独立 JS 运行时，通常需要数 GB 空闲内存）；Linux/macOS 先在当前 shell 执行 `ulimit -n 20000`，Windows 保持默认动态端口范围并依赖 keep-alive 复用连接，不要开启 `noConnectionReuse`；压测期间不同时运行 `pnpm dev` 或其他重负载任务。

```mermaid
flowchart LR
  R["test/load/run.ts<br/>隔离网关子进程 · 生成临时配置 · 汇总判定"] --> K["k6（单进程 · 5000 VU）<br/>baseline / streaming / reload / fault / logging"]
  R --> S["stream-client.ts（node:http）<br/>20 MB 慢速下载 · 限速上传 · 逐块摘要"]
  K --> G["dev-gateway 子进程<br/>随机端口 · 临时 gateway.config.json"]
  S --> G
  R -. "每 2 s PUT /_gateway/config（S4）<br/>切换桩上游模式（S5）" .-> G
  G --> U["桩上游（随机端口）<br/>1 KB JSON / 16 KB 慢流 / 20 MB 分块 / 挂起 / 断开"]
  K -. "直连基线（不经网关）" .-> U
  G -. "RSS · heap · 事件循环延迟（--import 采样）" .-> R
```

### 场景与判定

发压参数与阈值初值集中在 `test/load/constant.ts`，由 `run.ts` 通过 `-e` 传给 k6，k6 脚本内不写默认值；首次实测后随脚本校准，不散落在场景代码里。主要常量：

| 常量                                          | 初值            | 用途                                         |
| --------------------------------------------- | --------------- | -------------------------------------------- |
| `LOAD_CONCURRENCY`                            | `5000`          | 并发 VU / 连接数                             |
| `LOAD_RAMP_SECONDS` / `LOAD_HOLD_SECONDS`     | `30` / `120`    | 升压与稳压时长（结束后降压实测数据不计）     |
| `LOAD_THINK_TIME_MS`                          | `1000`          | 每个 VU 两轮请求间隔，决定稳态约 5000 req/s  |
| `LOAD_LARGE_BYTES`                            | 20 MiB          | 大上传 / 大下载载荷                          |
| `LOAD_LARGE_CONCURRENCY`                      | `10`            | 大体积场景并发（见下方说明）                 |
| `LOAD_CHUNK_BYTES` / `LOAD_CHUNK_INTERVAL_MS` | 64 KiB / `100`  | 20 MiB 慢速分块，全程约 32 s，跨过 30 s 超时 |
| `LOAD_UPLOAD_RATE_BYTES_PER_SECOND`           | 8 MiB/s         | 桩上游限速读取请求体                         |
| `LOAD_SLOW_STREAM_BYTES` / `_DURATION_MS`     | 16 KiB / `2000` | S2b 每个响应的分块总字节与时长               |
| `LOAD_RSS_GROWTH_LIMIT_BYTES`                 | 128 MiB         | 各场景 RSS 峰值相对空载的上限                |
| `LOAD_EVENT_LOOP_P99_LIMIT_MS`                | `50`            | 网关事件循环延迟 P99 上限                    |
| `LOAD_P99_OVERHEAD_LIMIT_MS`                  | `20`            | 网关相对直连基线的 p99 增量上限              |
| `LOAD_RPS_RATIO_MIN`                          | `0.8`           | 网关 RPS 相对直连基线的下限                  |
| `LOAD_PROBE_INTERVAL_MS`                      | `100`           | 健康探针间隔                                 |

| 场景              | 打什么                                                                                             | 发压方式                                                                                     | 判定                                                                                                                          |
| ----------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| S1 5000 并发基线  | 1 KB JSON 响应，直连桩上游 vs 经网关                                                               | k6：5000 VU，间隔 1 s，升压 30 s + 稳压 120 s；两种路径交替各 3 轮取中位数                   | 实际 VU 达 5000；`http_req_failed` 为 0；网关 RPS ≥ 直连 × 0.8；网关 p99 ≤ 直连 p99 + 20 ms                                   |
| S1b 饱和参考      | 同上，但 VU 无间隔连续请求                                                                         | k6：5000 VU，60 s                                                                            | 不作为门槛：记录最大 RPS、p99 与错误构成；进程不退出、RSS 有界、停止后 5 s 内延迟回落                                         |
| S2a 大响应下载    | 桩上游按 64 KiB / 100 ms 推 20 MiB，全程约 32 s，经网关下载                                        | `stream-client.ts`：10 并发，逐块 sha256                                                     | 字节数与摘要一致；不被 30 s 上游超时误断；RSS 峰值 ≤ 空载 + 128 MiB                                                           |
| S2b 5000 并发慢流 | 每响应 16 KiB，分 8 块、每块间隔 250 ms 推完，5000 条在途流式响应                                  | k6：5000 VU 无间隔                                                                           | `http_req_failed` 为 0；响应长度正确；RSS 达标；无超时                                                                        |
| S3 大请求上传     | 20 MiB 请求体，桩上游按 8 MiB/s 限速读取                                                           | `stream-client.ts`：10 并发 × 3 轮，逐块摘要                                                 | 桩上游收到完整字节且摘要一致；网关不自行返回 413；RSS 达标；不被超时误断                                                      |
| S4 配置热更新     | 5000 VU 常压一条指向桩上游的稳定路由，后台每 2 s 保存一次配置                                      | k6 + `run.ts`：稳压期在日志级别、非目标路由的允许方法、另一适配器地址之间切换                | 稳定路由 0 个 5xx / 超时；`revision` 单调递增；每次保存都写文件并生效；在途请求不中断；保存日志条数 = 保存次数                |
| S5 上游故障       | 5000 VU 常压，稳压期按时间窗把桩上游切为挂起、断开、恢复                                           | k6 + `run.ts`：临时配置把上游超时缩短为 2 s；切换时间戳由 `run.ts` 记录，k6 样本按时间窗分桶 | 挂起段 ≥ 99% 为 504、断开段 ≥ 99% 为 502，均为统一外壳且带 `requestId`；故障期间 `/healthz` 仍 200；恢复段 0 错误；进程不退出 |
| S6 日志压力       | S1 的 5000 VU 负载分别以 `logging.toFile: false` 与 `true` 各跑一轮，同时每 100 ms 探测 `/healthz` | k6 + `run.ts` 探针                                                                           | 两轮均 0 失败；开启落盘时事件循环 P99 ≤ 50 ms、`/healthz` 探针 p99 ≤ 100 ms；开启落盘 RPS ≥ 关闭时的 70%                      |

阈值说明：

- **S1 的相对门槛**是初始值。同一台机器上 k6、网关、桩上游共享 CPU，绝对数字随机器波动，可复现的是“网关相对直连多出多少”；首次实测后按实际基线与抖动调整 `LOAD_P99_OVERHEAD_LIMIT_MS` 与 `LOAD_RPS_RATIO_MIN`，调整理由记录在提交说明里。
- **S2a 刻意让慢速分块跨过 30 s 超时**：`services.upstreamTimeoutMs` 约束的是等待上游响应头的时长，不是整个响应的存活时长；如果实现把超时当成整请求上限，这个用例会在 30 s 处断流并失败。
- **大体积场景固定 10 并发，不跑 5000**：5000 × 20 MiB 意味着上传/下载 100 GB 级流量且 k6 内存被响应体撑爆，测到的是发压机而不是网关。流式正确性由 S2a/S3 按字节验证，5000 并发下的流式压力由 S2b（5000 条在途慢流）覆盖。
- **S5 的写法**：k6 运行前把桩上游设为正常模式，升压完成后 `run.ts` 在记录的时间戳依次切换为挂起 30 s、断开 30 s、恢复 60 s；k6 的响应断言接受 200/502/504 三种状态，`run.ts` 再用 k6 的逐请求样本按时间窗核对各段状态分布，允许切换边界上的少量在途请求落到相邻段。挂起期间 504 比例接近 100% 是预期结果。
- **内存与泄漏判定**：`instrument.ts` 每 500 ms 上报 `rss`、`heapUsed` 和 `monitorEventLoopDelay` 的 p99；每个场景记录空载基线、峰值以及停止后 5 s 的值。判定看三点：峰值不超过空载 + 128 MiB、结束后回落到基线附近、多轮之间不逐轮抬升。

### 运行方式与结果

```bash
# 前置：安装 k6 并在当前 shell 提高文件描述符上限（Linux/macOS）
k6 version
ulimit -n 20000

# 全量场景（约 35–40 分钟），或只跑指定场景
pnpm --filter @3d-studio/dev-gateway loadtest
pnpm --filter @3d-studio/dev-gateway loadtest baseline
pnpm --filter @3d-studio/dev-gateway loadtest streaming

# 可选：输出机器可读结果，便于改动前后对比
pnpm --filter @3d-studio/dev-gateway loadtest baseline --json ./load-result.json
```

- 每个场景打印一行汇总：场景名、实际 VU、RPS、p50 / p95 / p99、失败率、RSS 峰值与回落值、事件循环 P99，以及通过 / 失败原因；任一门槛不通过时进程以非 0 退出。
- 结果只写本地或任务说明，**不提交仓库**：绝对 RPS 随机器波动，能复现的是相对关系与内存/延迟形态。需要对比两次改动时，在同一台机器、同一 k6 版本、相同后台负载条件下各跑一轮。
- 全量压测不接入 `pnpm test` 与 CI：单次约 35–40 分钟且依赖机器性能，按「实施顺序」阶段 5 在本地人工执行并记录结论。

### 压测的边界

- 测的是“网关这一跳”的额外成本，不是线上容量：回环没有真实网络 RTT、TLS 与跨主机带宽；真实业务 API、SQLite 写入与监控 API 落盘不在压测范围内，真实服务只做功能冒烟。
- 5000 VU 由单台开发机的 k6 驱动，与网关争抢 CPU 与内存；需要更干净的容量数字时，把 k6 放到另一台机器、将目标地址改为网关的局域网地址（仅压测期间临时放通，压测结束恢复回环绑定），判定口径不变。
- WebSocket / HMR 的持续帧转发不在 k6 压测范围，只由集成用例 8、17 验证握手与转发路径；负载只覆盖 HTTP。
- 压测不改写仓库配置；S4/S6 的配置变更全部发生在临时目录的 `gateway.config.json` 上，结束即随临时目录清理。

## 常见问题排查

| 现象                                    | 可能原因                                                                                                     | 处理                                                                         |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------- |
| 刷新或登出返回 403                      | 认证服务 `CORS_ORIGINS` 未包含 `http://localhost:8080`；或请求缺失 `x-3d-studio-client` 头                   | 补齐白名单；确认请求由前端 `authClient` 发出                                 |
| 登录成功但后续接口 401、请求不带 Cookie | 页面与请求混用了 `localhost` 和 `127.0.0.1`                                                                  | 页面、网关、各服务地址统一写 `localhost`                                     |
| 接口返回 502                            | 上游没启动，或 Vite 端口被占用顺延导致上游地址失效                                                           | 访问 `/healthz/upstreams` 定位；把 Vite 改为 `strictPort: true`              |
| 页面打不开，或大屏资源、HMR 异常        | 监控大屏未配置 `base: '/monitor/'`；两个 Vite 未固定端口；网关未启动                                         | 核对大屏 Vite 配置、两个 Vite 的 `strictPort` 与 `/healthz/upstreams`        |
| 请求路径出现 `/api/v1/api/v1`           | `VITE_*` 误带 `/api/v1` 前缀                                                                                 | `VITE_*` 只填源地址                                                          |
| 页面加载了但 HMR 不生效                 | 升级请求没有到达对应 Vite 服务器                                                                             | 检查命中规则的 `websocket` 开关与浏览器控制台的 ws 地址                      |
| 菜单里没有「网关配置」                  | 监控大屏未设置 `VITE_GATEWAY_ADMIN_BASE_URL`，或改后未重启 Vite 开发服务器                                   | 在本地 `.env` 中设置并重启；确认从 `http://localhost:8080/monitor/` 打开     |
| 保存配置返回 401                        | 管理接口要求令牌且 Access Token 过期/未登录，或认证服务不可用导致拉不到 JWKS；也可能是自己关闭了令牌开关引发 | 重新登录；确认认证服务与 `auth` 适配地址正常；若关掉了令牌开关按配置文件恢复 |
| 保存配置返回 403                        | 缺少 `x-3d-studio-client` 头、`Origin` 不在 `access.admin.allowedOrigins`，或直接从 5174 跨源调用            | 从 `http://localhost:8080/monitor/` 打开；必要时编辑配置文件恢复来源白名单   |
| 保存配置返回 409                        | 其他标签页或窗口已保存，当前页面的 `revision` 过期                                                           | 点击「重新加载」获取最新配置后再改                                           |
| 保存配置返回 500                        | `gateway.config.json` 写入失败，或新日志文件流无法打开                                                       | 查看网关错误日志 `gateway.config.writeFailed` 与日志目录权限                 |
| 未命中路由返回 404                      | 路由表没有启用规则覆盖该路径（例如删掉或停用了 `/` 兜底规则）                                                | 在「网关配置 → 路由处理」补回规则并保存                                      |
| 某接口由网关返回 405                    | 命中的路由开启了「允许的方法」且未包含当前方法，或预检 `OPTIONS` 未放行                                      | 在路由处理弹窗补齐允许方法，跨源场景需包含 `OPTIONS`                         |
| 某接口由网关返回 401                    | 命中的路由开启了「网关先验令牌」，但请求未带、带错或带过期 Access Token                                      | 登录后重试；或把该路由的登录校验改回「跟随上游」                             |
| 调整日志后没有输出                      | `logging.level` 被设为 `silent`，或级别高于日志级别；`toFile` 关闭时仅终端输出                               | 在「网关配置 → 日志记录」调整级别并保存，检查日志目录权限                    |
| 修改适配器后请求或管理接口全部失败      | 适配器 `baseUrl` 写错；修改 `auth` 适配地址会让管理接口拉不到 JWKS                                           | 访问 `/healthz/upstreams` 定位；手工编辑 `gateway.config.json` 改回并重启    |
| 改完路由或配置页设置后页面打不开        | 修改或停用了 `/monitor` 规则；或访问控制不再接受当前来源/登录态                                              | 手工编辑 `gateway.config.json` 改回后重启网关，或 `git restore` 该文件       |

## 实施顺序

按可独立验收的切片推进，每步结束都应通过该包相关的 `lint`、`typecheck`、`test`（涉及前端配置时另跑前端校验）：

| 阶段           | 内容                                                                                                                                                                                                                | 完成标志                                                           |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 0 脚手架与配置 | 新建 `apps/backend/dev-gateway`，启动环境变量与 `gateway.config.json` 四类配置校验、共享契约类型、常量、日志器、`turbo.json` 与 `.env.example` 登记                                                                 | 配置校验测试通过；`pnpm install` 后 workspace 识别新包             |
| 1 网关核心     | 由配置驱动匹配与改写、流式转发、路由级访问控制（登录校验/允许方法）、请求 ID、访问日志、错误处理、健康检查、WebSocket 升级、接入 `@3d-studio/monitor-node`（请求/错误中间件、进程指标、关闭冲刷）与用例 1–9、11、18 | 核心集成用例通过，网关可独立运行                                   |
| 2 前端接入     | 前端 `.env` 指向 8080、两个 Vite 配置（大屏 `base: '/monitor/'`、`strictPort: true`）、三个服务白名单加入 8080                                                                                                      | 手工验收 1–8 通过                                                  |
| 3 配置管理接口 | `/_gateway/config` 管理接口（来源守卫、按开关验签、四类配置校验、原子写回、热提交）；日志热切换、适配器与访问控制生效语义                                                                                           | 用例 10、12–17 通过；`curl` 读写配置与冲突/拒绝路径符合契约        |
| 4 网关配置页   | 监控大屏「网关配置」页面与四个标签页、弹窗、脏标记、保存与二次确认                                                                                                                                                  | 手工验收 9–14 通过；四类配置从页面修改即时生效且重启后保留         |
| 5 压测         | k6 5000 并发脚本与流式客户端压测脚本、内存/事件循环采样、阈值校准；跑通 S1–S6 并记录结果                                                                                                                            | 5000 并发稳压 120 s 全部场景达标；阈值与实测基线写入提交说明       |
| 6 收尾         | 手工验收全量回归、README 与本文同步、清理遗留偏差                                                                                                                                                                   | 根 README 与 `docs/operations.md` 的服务清单、命令与错误示例已更新 |

## 限制与后续事项

- 网关仅用于本地开发：被转发的请求不附带网关自己的 TLS、认证、鉴权与限流；只有配置管理接口额外校验登录令牌。除非显式修改 `GATEWAY_HOST`，否则拒绝非回环地址绑定；不得部署到共享或公网环境。管理接口的令牌校验只保护网关自身配置，不改变被转发请求的认证方式。
- 配置页保存会直接改写仓库内的 `apps/backend/dev-gateway/gateway.config.json`，本地实验产生的改动会出现在 `git diff` 中；需要恢复到仓库默认配置时使用 `git restore` 后重启网关。运行期间手工编辑该文件不触发热加载。
- 路由只支持 `proxy` 一种处理方式；固定响应/mock、正则路径、请求头改写不在范围内。路由级访问控制只提供「网关先验 Access Token」与「允许方法」两项，不内置用户/角色权限、IP 黑白名单或限流。
- 日志目录由启动环境变量 `GATEWAY_LOG_DIR` 固定，页面只能改级别、落盘开关、单文件上限与保留天数；日志内容的字段结构不通过页面配置。
- 服务适配支持新增和编辑任意 http(s) 上游地址与健康检查路径，但只在本机开发工具内使用；页面不提供 TLS 证书、请求头注入或协议转换等适配能力。
- 监控大屏挂到 `/monitor/` 下的 Vite `base` 调整、两个 Vite 的 `strictPort` 与三个服务的白名单变更尚未实施，需与网关在同一次变更中一起完成。
- 认证服务与监控 API 的 OpenAPI 文档未通过网关暴露；如果工具链需要单一源再显式加路由。
- 请求 ID 尚未端到端透传到监控 API 日志，需要监控 API 接受合法的入站 `x-request-id`。
- 根 README 的「错误统一结构」示例仍是旧版 `{ "error": { ... } }` 写法，与 `packages/shared` 的 `ApiErrorBody`（`data`/`msg`/`code`）及实际实现不一致；网关按后者实现，根 README 示例是否修订需人工确认后再改。
- 监控 API 与业务 API 的限流在网关之后按回环地址计数，多人共享同一台开发机时不会按真实来源区分。
- 不做响应压缩、缓存或请求重放；对回环开发代理而言没有必要，反而会掩盖上游的真实行为。
- 压测目标是 5000 并发连接但不代表线上容量：结果受同一台开发机 CPU、k6 版本与后台负载影响，只在同机同条件下做相对比较；压测不接入 `pnpm test` 与 CI，大体积流式场景固定 10 并发而非 5000。
- 后端监控只上报 API 事件、慢请求与进程指标、未预期异常，不采集请求头、查询串、请求体与响应体；事件不含 `requestId`，`page.path` 是原始请求路径而非路由模板，因此不能按请求 ID 或路由模式与访问日志精确对齐。`MONITOR_*` 属于进程级环境变量，不写入 `gateway.config.json`，配置页不展示也不支持热更新。
- 监控上报受监控 API 默认限流（每 IP + 应用每 60 秒 120 次请求）与 SDK 队列上限（200 条）约束；5000 并发或持续高流量下事件会被丢弃并出现 429，这是防雪崩的有界行为，压测与容量观察必须关闭 `MONITOR_NODE_ENABLED`。
