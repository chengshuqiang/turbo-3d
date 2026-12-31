# 单点登录与 JWT 双 Token 设计方案

> 状态：已按第 12 节实施（认证服务位于 `apps/backend/auth`，业务 API 位于 `apps/backend/api`，
> 两个前端位于 `apps/frontend/*`；本文中的 `apps/auth` 等旧路径为设计记录）。
> 实现说明与运行手册见 [authentication.md](./authentication.md)。
> 范围：新增独立认证服务，改造业务 API、监控 API、web 与监控大屏，并新增 `packages/auth-jwt`。

## 1. 需求拆解

| 需求                                 | 设计响应                                                                                  |
| ------------------------------------ | ----------------------------------------------------------------------------------------- |
| 登录独立成后端项目，Node + Express   | 新增 `apps/auth`（`@3d-studio/auth`），端口 4020，沿用现有 Express + TypeScript 分层      |
| web 与 monitor-dashboard 都要登录    | 两个前端各自提供登录页，统一调用认证服务                                                  |
| SSO：登录一个账号可访问两个系统      | 认证服务下发共享的 HttpOnly Refresh Cookie，两个前端用同一份会话换取各自的 Access Token   |
| JWT 双 Token、无痛刷新、过期 30 分钟 | Access JWT 30 分钟 + Refresh JWT 7 天，过期前静默刷新，刷新令牌轮换                       |
| 认证服务接入后端监控                 | 复用 `@3d-studio/monitor-node`，appId 为 `3d-studio-auth`，上报请求、耗时、错误与进程指标 |

## 2. 现状与差距

| 现状                          | 位置                                                 | 与目标的差距                                   |
| ----------------------------- | ---------------------------------------------------- | ---------------------------------------------- |
| 认证逻辑嵌在业务 API          | `apps/api/src/modules/auth`                          | 需要整体迁出为独立服务                         |
| 服务端会话 + HttpOnly Cookie  | `JsonSessionStore`、`data/sessions.json`             | 改为 JWT，不再使用 express-session             |
| CSRF 依赖会话 token           | `require-csrf-token.ts`                              | JWT 走 Authorization 头，CSRF 面收窄到刷新接口 |
| 只有 web 有登录页             | `apps/web/src/pages/auth`                            | monitor-dashboard 需要新增登录                 |
| 大屏手工填写地址与查询令牌    | `ConfigGate`、`MonitorClientConfig.token`            | 改为登录后使用 Access Token                    |
| monitor-api 只接受静态 Bearer | `MONITOR_QUERY_TOKEN`                                | 需要同时接受 JWT                               |
| 无刷新机制                    | 会话 8 小时固定                                      | 需要双 Token 与静默刷新                        |
| 用户存于 `data/users.json`    | `UserRepository`                                     | 迁移到认证服务读取                             |
| 首个用户认领无主项目          | `ProjectRepository.claimUnownedProjectsForFirstUser` | API 不再持有用户表，需要改为一次性迁移脚本     |

## 3. 目标架构

```mermaid
flowchart LR
  subgraph Browser[浏览器]
    W["web :5173"]
    D["monitor-dashboard :5174"]
  end

  A["auth :4020（新增）"]
  P["api :4000"]
  M["monitor-api :4010"]

  W -->|登录 / 刷新 / 登出| A
  D -->|登录 / 刷新 / 登出| A
  W -->|Authorization: Bearer Access JWT| P
  D -->|Authorization: Bearer Access JWT| M
  A -->|monitor-node 事件上报| M
  A --- S[("data/users.json + refresh-sessions.json")]
  P --- PR[("data/projects + assets")]
  M --- ML[("监控独立存储")]
```

| 服务                     | 端口 | 职责                                              |
| ------------------------ | ---- | ------------------------------------------------- |
| `apps/web`               | 5173 | 业务前端，携带 Access JWT 调用 `apps/api`         |
| `apps/monitor-dashboard` | 5174 | 监控大屏，携带 Access JWT 调用 `apps/monitor-api` |
| `apps/api`               | 4000 | 业务接口，只做 JWT 验签与按用户隔离               |
| `apps/monitor-api`       | 4010 | 监控上报与查询，查询支持 JWT，保留静态令牌        |
| `apps/auth`              | 4020 | 注册、登录、刷新、登出、JWKS、健康检查            |

## 4. 双 Token 设计

### 4.1 令牌对比

| 项         | Access Token                  | Refresh Token                  |
| ---------- | ----------------------------- | ------------------------------ |
| 形式       | JWT（RS256）                  | JWT（RS256，typ=refresh）      |
| 有效期     | 30 分钟（1800 秒）            | 7 天（604800 秒）              |
| 存储位置   | 前端 JS 内存                  | 认证服务域下的 HttpOnly Cookie |
| 传输方式   | `Authorization: Bearer`       | 仅发送到 `/api/v1/auth/*`      |
| 是否可撤销 | 到期前不可撤销（短命）        | 可撤销，服务端记录 jti 与状态  |
| 主要用途   | 调用业务 API 与大屏查询       | 换取新的 Access Token          |
| 返回格式   | 带 `Bearer ` 前缀的完整字符串 | 仅通过 HttpOnly Cookie 传输    |

### 4.2 Claims

Access Token：

```json
{
  "iss": "3d-studio-auth",
  "aud": ["3d-studio-api", "3d-studio-monitor-api"],
  "sub": "用户 ID",
  "email": "name@example.com",
  "typ": "access",
  "jti": "唯一 ID",
  "iat": 1730000000,
  "exp": 1730001800
}
```

Refresh Token 额外带 `"typ": "refresh"` 与 `"fid"`（刷新令牌族 ID），并只在认证服务内部使用。

### 4.3 无痛刷新策略

- 前端在 Access Token 过期前 2 分钟主动刷新（定时器）。
- 任意请求返回 401 时，触发一次单飞（single-flight）刷新，成功后重放原请求一次。
- 刷新失败（401/403）时清空登录态并展示登录页；网络错误保留登录态并提示重试，避免误登出。
- 刷新由认证服务完成：校验 Refresh Cookie → 校验 jti 状态 → 轮换 Refresh Token → 返回新 Access Token。

### 4.4 刷新令牌轮换与重放检测

- 每次刷新都签发新的 Refresh JWT 与新 jti，旧 jti 标记为 `rotated`。
- 已轮换的 jti 再次使用：30 秒宽限期内视为并发请求，正常返回；超过宽限期视为令牌泄露，撤销整个令牌族并返回 401。
- 服务端仅保存 jti 的哈希、族 ID、用户 ID、过期时间与状态，不保存令牌原文。

### 4.5 多标签页与并发刷新

- 同一前端内使用 `BroadcastChannel('3d-studio-auth')` 同步登录、登出、Token 更新，避免多标签页重复刷新。
- 跨前端（web 与 dashboard）不共享 Access Token，只共享 Refresh Cookie；两边各自刷新，刷新宽限期用于吸收并发。

### 4.6 关于「Token 过期时间 30 分钟」

本文默认解释为 **Access Token 最长 30 分钟**，Refresh Token 用于无痛续期。若你的本意是「整个会话空闲 30 分钟即失效」，则 Refresh Token 也应限制为 30 分钟，需要用户每 30 分钟至少操作一次，体验差异较大。该点列入第 15 节待确认。

## 5. SSO 实现

### 5.1 共享载体

- Refresh Cookie 名称为 `3d_studio_rt`，属性为 `HttpOnly`、`SameSite=Lax`、`Path=/api/v1/auth`、生产环境 `Secure`。
- Cookie 由认证服务（localhost:4020）下发，浏览器对同一主机不区分端口，因此 web(5173) 与 dashboard(5174) 都能通过认证服务读取同一份会话。
- 生产环境若两个前端与认证服务位于同一父域（如 `*.example.com`），通过 `COOKIE_DOMAIN` 设置父域即可共享；若跨站点部署，则需要 `SameSite=None; Secure`。

### 5.2 登录时序

```mermaid
sequenceDiagram
  participant U as 用户
  participant W as web
  participant D as dashboard
  participant A as auth
  participant P as api
  participant M as monitor-api

  U->>W: 输入邮箱与密码
  W->>A: POST /api/v1/auth/login（Origin 白名单）
  A-->>W: AccessToken + Set-Cookie RefreshToken
  W->>P: GET /api/v1/projects（Bearer）
  P-->>W: 200 统一响应体

  U->>D: 打开监控大屏
  D->>A: POST /api/v1/auth/refresh（自动携带 Cookie）
  A-->>D: 新 AccessToken + 轮换 Cookie
  D->>M: GET /api/v1/aggregate（Bearer）
  M-->>D: 200 统一响应体
```

### 5.3 登录态恢复与跨系统感知

- 两个前端启动时都调用 `POST /api/v1/auth/refresh`：成功即视为已登录，失败进入登录页。
- 页面重新获得焦点（`focus` / `visibilitychange`）且当前无 Token 时再次尝试刷新，用于感知另一个系统的登录。
- 登出调用 `POST /api/v1/auth/logout`，服务端撤销令牌族并清除 Cookie；另一个前端下次刷新即失败，回到登录页。

### 5.4 登录页归属

采用「每个前端自带登录页、共用认证服务」的方式，满足「两个项目都要做登录功能」；不使用跳转到中央登录页的重定向 SSO，避免跨域跳转与回跳参数问题。后续若接入第三方 OAuth，可在认证服务内部扩展。

## 6. 认证服务设计（apps/auth）

### 6.1 目录结构

```text
apps/auth/
├── src/
│   ├── app.ts                  # Express 装配：CORS、Origin 校验、限流、路由、监控、错误处理
│   ├── server.ts               # 启动、优雅退出、monitor-node 启停
│   ├── common/                 # api-error、api-response、constant、validation
│   ├── config/                 # 环境变量解析与校验
│   ├── middleware/             # request-context、request-logger、origin-guard、error-handler
│   ├── modules/
│   │   ├── auth/               # routes、controllers、services、dto、types
│   │   ├── users/              # models、repositories（迁移现有 users.json 实现）
│   │   └── tokens/             # jwt-service、refresh-session-repository、types
│   └── monitor/                # monitor-node 配置与装配
├── test/
└── package.json
```

分层与现有 API 一致：Routes 不写业务，Controllers 不直接访问文件，Services 不依赖 Express。

### 6.2 接口清单

| 方法 | 路径                                 | 鉴权           | 说明                                 |
| ---- | ------------------------------------ | -------------- | ------------------------------------ |
| POST | `/api/v1/auth/register`              | 无             | 注册并直接登录，限流                 |
| POST | `/api/v1/auth/login`                 | 无             | 登录，限流                           |
| POST | `/api/v1/auth/refresh`               | Refresh Cookie | 轮换刷新令牌并返回新 Access Token    |
| POST | `/api/v1/auth/logout`                | Refresh Cookie | 撤销当前令牌族并清除 Cookie          |
| GET  | `/api/v1/auth/me`                    | Access JWT     | 返回当前用户资料                     |
| GET  | `/api/v1/auth/.well-known/jwks.json` | 无             | 公钥集合，供 api 与 monitor-api 验签 |
| GET  | `/health`                            | 无             | 健康检查                             |

统一响应体沿用 `{ data, msg, code }`。

### 6.3 响应示例

登录成功：

```json
{
  "data": {
    "user": { "id": "uuid", "email": "name@example.com", "createdAt": "2026-01-01T00:00:00.000Z" },
    "accessToken": "Bearer eyJhbGciOiJSUzI1NiIs...",
    "expiresIn": 1800
  },
  "msg": "登录成功",
  "code": 200
}
```

刷新成功：返回同样的 `user`、`accessToken`（已包含 `Bearer ` 前缀）、`expiresIn`，并通过 `Set-Cookie` 下发轮换后的 Refresh Token。

失败示例（业务 code 沿用 HTTP 状态码）：

```json
{
  "data": { "details": [{ "path": "password", "message": "密码至少需要 12 个字符" }] },
  "msg": "登录信息不合法",
  "code": 400
}
```

### 6.4 数据模型

```text
data/
├── users.json                  # 沿用现有文件，字段不变
└── refresh-sessions.json       # 新增：刷新令牌状态
```

`refresh-sessions.json`：

```json
{
  "formatVersion": 1,
  "sessions": [
    {
      "jtiHash": "sha256",
      "familyId": "uuid",
      "userId": "uuid",
      "status": "active",
      "issuedAt": "ISO",
      "expiresAt": "ISO",
      "rotatedAt": null,
      "rotatedTo": null,
      "userAgentHash": "sha256",
      "createdIp": "203.0.113.10"
    }
  ]
}
```

启动与会话写入时清理过期记录；写入使用现有原子写入工具。

### 6.5 配置项

| 变量                                       | 说明                         | 默认                                          |
| ------------------------------------------ | ---------------------------- | --------------------------------------------- |
| `PORT`                                     | 认证服务端口                 | 4020                                          |
| `HOST`                                     | 监听地址                     | 0.0.0.0                                       |
| `NODE_ENV`                                 | 运行环境，决定 Secure Cookie | development                                   |
| `CORS_ORIGINS`                             | 允许的来源，逗号分隔         | `http://localhost:5173,http://localhost:5174` |
| `DATA_DIR`                                 | 用户与刷新会话目录           | `./data`                                      |
| `JWT_PRIVATE_KEY` / `JWT_PRIVATE_KEY_PATH` | RS256 私钥                   | 开发环境读取本地密钥目录                      |
| `JWT_PUBLIC_KEY` / `JWT_PUBLIC_KEY_PATH`   | RS256 公钥                   | 同上                                          |
| `JWT_ISSUER`                               | 签发者                       | `3d-studio-auth`                              |
| `JWT_AUDIENCE`                             | 受众                         | `3d-studio-api,3d-studio-monitor-api`         |
| `ACCESS_TOKEN_TTL_SECONDS`                 | Access Token 有效期          | 1800                                          |
| `REFRESH_TOKEN_TTL_SECONDS`                | Refresh Token 有效期         | 604800                                        |
| `REFRESH_ROTATE_GRACE_SECONDS`             | 并发刷新宽限                 | 30                                            |
| `COOKIE_DOMAIN`                            | Refresh Cookie 域            | 空（主机级）                                  |
| `COOKIE_SECURE`                            | 是否强制 Secure              | 生产为 true                                   |
| `MONITOR_NODE_ENABLED`                     | 是否启用后端监控             | false                                         |
| `MONITOR_API_BASE_URL`                     | monitor-api 地址             | 空                                            |
| `MONITOR_APP_NAME` / `MONITOR_APP_ID`      | 监控应用标识                 | `3d-studio-auth`                              |
| `MONITOR_ENVIRONMENT` / `MONITOR_RELEASE`  | 监控环境与版本               | 同 API 约定                                   |
| `MONITOR_SLOW_REQUEST_MS`                  | 慢请求阈值                   | 1000                                          |

### 6.6 密钥管理

- 采用 RS256：私钥只在认证服务，api 与 monitor-api 只持有公钥。
- 公钥通过 `GET /api/v1/auth/.well-known/jwks.json` 暴露，带 `kid`，支持轮换期间同时发布新旧公钥。
- 私钥不写入仓库：开发环境使用 gitignored 密钥目录或环境变量，生产环境由部署平台注入。
- 验签固定 `RS256`，拒绝 `none` 与算法混淆；允许 30 秒时钟偏移。

## 7. 业务 API 改造（apps/api）

### 7.1 鉴权方式

- 新增 `requireAccessToken` 中间件：从 `Authorization: Bearer` 取 Token，验签并校验 `iss`、`aud`、`typ=access` 与 `exp`，把 `sub` 写入 `req.authenticatedUserId`。
- 所有 `/projects` 路由改为该中间件；项目、资源、生成任务的所有权判断逻辑不变。
- 401 响应带 `WWW-Authenticate: Bearer`，统一响应体 `code=401`。
- CORS 允许 `Authorization` 请求头。

### 7.2 移除项

- 删除 `apps/api/src/modules/auth` 全部代码与 `/auth/*` 路由。
- 删除 `express-session`、`JsonSessionStore`、`require-csrf-token`、会话相关配置与健康检查依赖。
- 删除 `apps/api` 对 `users.json` 的读取；`ProjectRepository` 不再注入 `UserRepository`。
- 删除会话与 CSRF 相关常量、测试与 OpenAPI 片段。

### 7.3 用户数据与「无主项目」迁移

现有 `claimUnownedProjectsForFirstUser` 依赖 `UserRepository.findFirstUserId()`。API 不再持有用户表后，改为一次性迁移脚本：

1. 从 `data/users.json` 读取最早创建的用户 ID。
2. 遍历 `data/projects`，把 `userId === null` 的项目写入该用户 ID。
3. 脚本幂等，可重复执行。

迁移完成后删除仓储中的认领逻辑。

## 8. monitor-api 改造

- 查询接口鉴权改为「JWT 或静态令牌」二选一：
  - JWT：验签通过且 `aud` 包含 `3d-studio-monitor-api` 即放行；
  - 静态令牌：保留 `MONITOR_QUERY_TOKEN`，用于脚本、CI 与现有测试。
- 上报接口保持无凭证，仅保留限流与隐私字段校验。
- CORS 允许 `Authorization` 头。
- 大屏不再需要手工输入查询令牌。
- 监控存储、日志目录与会话仍与业务系统完全隔离，JWT 只用于身份校验。

## 9. 前端改造

### 9.1 公共请求层

- Access Token 只放内存（web 用 Pinia store，dashboard 用 React Context），不写 LocalStorage。
- 认证服务返回的 `accessToken` 已包含 `Bearer ` 前缀，请求层直接作为 `Authorization` 头的值，不再单独返回或拼接 `tokenType`。
- 请求拦截器附加 `Authorization`；401 时进入单飞刷新并重放一次。
- 刷新调用认证服务时必须开启 `credentials: 'include'`（web 为 `withCredentials: true`）。
- 认证服务请求禁止携带 Cookie 以外的登录信息。

### 9.2 web

- `use-auth-store` 状态改为 `initializing | authenticated | anonymous | error`，启动调用 `refresh` 恢复会话。
- 登录 / 注册页改为调用认证服务；邮箱、密码校验规则沿用现有 12–72 字符。
- 移除 CSRF token 获取与请求头逻辑、401 会话过期事件改为刷新逻辑。
- 保留 `App.vue` 的登录门禁与路由懒加载骨架屏。

### 9.3 monitor-dashboard

- 新增登录页与认证上下文，未登录不渲染大屏。
- 移除配置弹窗中的查询令牌输入；monitor-api 地址改为 `VITE_MONITOR_API_BASE_URL`，应用过滤与自动刷新保留。
- 请求层改为 Bearer Access JWT，401 走刷新；刷新失败回到登录页。
- 登录页与 web 共用同一个认证服务，因此天然 SSO。

## 10. 认证服务接入后端监控

- 复用 `@3d-studio/monitor-node`，初始化参数：`appName/appId = 3d-studio-auth`、`environment`、`release`、`slowRequestThresholdMs`。
- `requestMiddleware()` 在业务路由之前注册，`errorMiddleware()` 在统一错误处理之前注册。
- 优雅退出时调用 `monitor.stop()`，尽量清空事件队列。
- 上报内容仅包含方法、路由、状态码、耗时、错误类型与进程指标；不包含请求体、Cookie、Authorization、邮箱与密码。
- 大屏应用筛选新增 `3d-studio-auth` 选项。

## 11. 安全设计

| 风险       | 措施                                                                 |
| ---------- | -------------------------------------------------------------------- |
| 密码泄露   | 继续使用 bcrypt（12 轮），永不返回与记录明文                         |
| Token 泄露 | Access 30 分钟短命；Refresh 仅 HttpOnly Cookie；支持撤销令牌族       |
| XSS 窃取   | Access Token 不落地存储；严格 CSP 由部署层配合                       |
| CSRF       | Refresh / Logout 要求 Origin 白名单 + 自定义请求头 + SameSite=Lax    |
| 暴力破解   | 登录 10 次 / 15 分钟 / IP；注册单独更严格限流                        |
| 令牌重放   | Refresh 轮换 + jti 状态 + 重放即撤销整个令牌族                       |
| 邮箱枚举   | 用户不存在时仍比对 dummy hash，失败文案统一                          |
| 日志泄露   | 不记录 Token、Cookie、密码、请求体；邮箱脱敏                         |
| 跨系统越权 | Access Token 受众区分 api 与 monitor-api；大屏权限待确认是否需要角色 |

## 12. 实施步骤（确认后执行）

1. `packages/shared`：新增认证契约（Token 响应、JWT Claims、错误码常量）与 `AUTH_*_HEADER` 等常量。
2. 新增 `packages/auth-jwt`：封装 jose 验签与 JWKS 缓存，供 api、monitor-api 复用。
3. 新增 `apps/auth`：迁移用户仓储与校验规则，新增 JWT 服务、刷新会话仓储、路由、限流、Origin 校验、监控接入。
4. `apps/api`：接入 JWT 验签，删除认证模块、会话与 CSRF，执行无主项目迁移脚本，更新 OpenAPI 与测试。
5. `apps/monitor-api`：查询鉴权支持 JWT，保留静态令牌，更新 OpenAPI 与测试。
6. `apps/web`：重写认证 store 与请求层，登录页改调认证服务，移除 CSRF 逻辑。
7. `apps/monitor-dashboard`：新增登录与认证上下文，请求层改 Bearer，移除令牌输入。
8. 根目录与各应用补充 `.env.example`、turbo `dev` 任务、README 与 `docs/` 文档。
9. 全量执行 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`。
10. 浏览器验证：web 登录 → 大屏自动登录；大屏登录 → web 自动登录；登出一处后另一处失效；Token 过期后无感刷新。

不自动提交代码，完成后汇报等待确认。

## 13. 测试计划

| 范围              | 用例                                                                                      |
| ----------------- | ----------------------------------------------------------------------------------------- |
| apps/auth         | 注册、登录、错误密码、重复邮箱、弱密码、限流、刷新轮换、重放撤销、登出、Cookie 属性、JWKS |
| apps/api          | 无 Token 401、过期 Token 401、错误受众 401、正常访问、项目与资源隔离                      |
| apps/monitor-api  | JWT 查询、静态令牌查询、无凭证 401、上报不受影响、CORS                                    |
| apps/web          | store 状态机、单飞刷新、401 重放、登录失败提示                                            |
| monitor-dashboard | 登录门禁、刷新失败回登录、Bearer 请求、登出                                               |
| 手动联调          | 双系统 SSO、跨标签页同步、30 分钟过期与静默续期                                           |

## 14. 风险与回滚

- 旧会话全部失效：上线后所有用户需要重新登录一次，属于预期变更。
- 若认证服务不可用，两个前端都无法登录，业务 API 也无法鉴权；部署时需保证认证服务先启动。
- 回滚方式：保留当前 `apps/api` 认证模块的独立提交点，必要时恢复旧前端与旧 API。
- JSON 刷新会话存储默认按单实例设计；多实例部署前需要改为共享存储。

## 15. 待确认决策

| 编号 | 决策                                                   | 推荐                                      |
| ---- | ------------------------------------------------------ | ----------------------------------------- |
| 1    | 「30 分钟」指 Access Token，还是整个会话空闲 30 分钟？ | Access 30 分钟 + Refresh 7 天             |
| 2    | 是否保留注册入口                                       | 保留，与现有功能一致                      |
| 3    | 大屏是否需要角色限制（仅管理员）                       | 先用「登录即可访问」，后续再加角色        |
| 4    | monitor-api 是否保留静态查询令牌                       | 保留，供脚本 / CI 使用                    |
| 5    | 大屏配置弹窗是否移除令牌输入                           | 移除，地址走环境变量                      |
| 6    | 用户数据是否直接复用 `data/users.json`                 | 复用，避免二次迁移                        |
| 7    | Refresh 会话存储用 JSON 还是 `node:sqlite`             | JSON，沿用现状；多实例再换                |
| 8    | 生产部署是否同一父域                                   | 是，便于共享 Cookie；否则需 SameSite=None |

## 16. 暂不包含

- 第三方 OAuth / OIDC 登录
- 邮箱验证、找回密码、修改密码
- 多因素认证
- 用户角色与权限管理（除第 15 节确认项外）
- 刷新令牌的设备管理界面
