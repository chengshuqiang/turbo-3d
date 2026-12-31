# 登录与单点登录（SSO）认证

> 本文对应当前代码实现：独立认证服务 + JWT 双 Token，web 与监控大屏共享 Refresh Cookie 实现 SSO。
> 设计背景与取舍见 [sso-auth-design.md](./sso-auth-design.md)。

## 1. 总览

| 项            | 实现                                                                 |
| ------------- | -------------------------------------------------------------------- |
| 认证服务      | `apps/backend/auth`（`@3d-studio/auth`），默认端口 4020              |
| 密码存储      | bcrypt（12 轮），只存哈希；用户不存在时也比对 dummy hash 防枚举      |
| Access Token  | JWT RS256，默认 30 分钟，值自带 `Bearer ` 前缀，只存前端内存         |
| Refresh Token | JWT，默认 7 天，仅通过 HttpOnly Cookie `3d_studio_rt` 传输           |
| Cookie 作用域 | Path=`/api/v1/auth`，SameSite=Lax，生产 HTTPS 下 Secure=true         |
| 刷新策略      | 每次刷新轮换 Refresh Token；服务端只存 jti 的 sha256                 |
| 重放检测      | 已轮换的 jti 在宽限期（30 秒）内视为并发，超期视为重放并撤销整族     |
| CSRF          | 刷新/登出要求自定义头 `x-3d-studio-client: 1` + Origin 白名单        |
| 业务鉴权      | 业务 API 只验签，受众 `3d-studio-api`                                |
| 监控鉴权      | monitor-api 查询验签，受众 `3d-studio-monitor-api`，静态令牌可选保留 |
| SSO           | web 与大屏同 host（不同端口）共享 Refresh Cookie，无额外跳转         |

服务与端口：

| 服务       | 地址                  | 说明                                   |
| ---------- | --------------------- | -------------------------------------- |
| 认证服务   | http://localhost:4020 | 注册、登录、刷新、登出、JWKS、健康检查 |
| 业务 API   | http://localhost:4000 | 只验签，按 `sub` 隔离项目数据          |
| 监控 API   | http://127.0.0.1:4010 | 上报免凭证，查询需 Access Token        |
| 建模工作区 | http://localhost:5173 | 登录入口                               |
| 监控大屏   | http://localhost:5174 | 复用同一登录态                         |

## 2. 代码位置

认证服务（`apps/backend/auth/src`）：

- `app.ts` / `server.ts`：装配与进程启动，监控中间件位于业务路由之前。
- `config/auth-config.ts`：环境变量解析、RSA 密钥加载与首次自动生成。
- `modules/auth/`：DTO、Service（注册/登录规则）、Controller（Cookie 与响应映射）、路由、限流、Origin 校验。
- `modules/tokens/`：JWT 签发、刷新会话仓储（只存 jti 哈希）、轮换与重放撤销。
- `modules/users/`：用户仓储（JSON）与实体映射。
- `middleware/require-access-token.ts`：`/me` 的 Access Token 校验。

公共包：

- `packages/shared`：认证常量（Cookie 名、路径、受众、TTL、限流字段长度）与类型（`AuthTokenResponse`、Claims、JWK）。
- `packages/auth-jwt`：jose 封装，提供签发器、Access/Refresh 验签器与 JWKS 缓存，供认证服务、业务 API、监控 API 复用。

前端：

- `apps/frontend/web/src/api/http.ts`：内存 Access Token 注入、统一响应解包、401 单飞刷新并重放一次。
- `apps/frontend/web/src/api/auth-api.ts`：认证服务客户端（独立地址、`withCredentials`）。
- `apps/frontend/web/src/stores/use-auth-store.ts`：登录态状态机、到期前静默刷新、多标签同步。
- `apps/frontend/monitor-dashboard/src/api/token.ts` + `hooks/use-auth.ts`：同一套内存令牌与静默刷新策略。

## 3. 接口

基础路径 `/api/v1/auth`，响应统一为 `{ data, msg, code }`。

| 方法 | 路径                     | 凭证                | 说明                                    |
| ---- | ------------------------ | ------------------- | --------------------------------------- |
| POST | `/register`              | 限流                | 注册并直接建立会话（201）               |
| POST | `/login`                 | 限流                | 登录；失败文案统一，不泄露账号是否存在  |
| POST | `/refresh`               | Refresh Cookie + 头 | 轮换 Refresh Token，返回新 Access Token |
| POST | `/logout`                | Refresh Cookie + 头 | 撤销当前令牌族并清除 Cookie             |
| GET  | `/me`                    | Authorization       | 返回当前用户                            |
| GET  | `/.well-known/jwks.json` | 无                  | 公钥集，业务/监控 API 用于验签          |
| GET  | `/health`（根路径）      | 无                  | 存储可用性与服务状态                    |

登录成功响应：

```json
{
  "data": {
    "user": {
      "id": "uuid",
      "email": "modeler@example.com",
      "createdAt": "2026-01-01T00:00:00.000Z"
    },
    "accessToken": "Bearer eyJhbGciOiJSUzI1NiIs...",
    "expiresIn": 1800
  },
  "msg": "操作成功",
  "code": 200
}
```

Access Token 载荷（摘要）：`iss=3d-studio-auth`、`sub=userId`、`aud=[3d-studio-api, 3d-studio-monitor-api]`、`typ=access`、`jti`、`iat/exp`。
Refresh Token 额外带 `fid`（令牌族 ID），只在认证服务内部使用，前端只接触 Cookie。

失败状态码：400 参数不合法、401 未登录/凭证失效、403 缺少客户端头或 Origin 不在白名单、409 邮箱已注册、429 触发限流。

## 4. Cookie 与 SSO

```text
Set-Cookie: 3d_studio_rt=<jwt>; Path=/api/v1/auth; HttpOnly; SameSite=Lax; Max-Age=604800[; Secure][; Domain=<COOKIE_DOMAIN>]
```

- Cookie 不带端口维度，因此同一 host 下的 5173（web）与 5174（大屏）天然共享，这是 SSO 的基础。
- 生产同父域部署时设置 `COOKIE_DOMAIN=.example.com` 并开启 `COOKIE_SECURE=true`；跨站部署需要 `SameSite=None`，本项目未启用。
- 认证服务的 `CORS_ORIGINS` 必须包含两个前端来源，且允许 `Authorization` 与 `x-3d-studio-client` 头。
- 前端只在内存保存 Access Token，刷新页面后用 Refresh Cookie 静默换回，长期凭证不落 Web Storage。

## 5. 刷新轮换与重放检测

```text
登录 ──► 会话(active, jti=A)
          │
   刷新(A) ├─► A: rotated→B，返回 B
          │
   刷新(B) └─► B: rotated→C，返回 C

并发：A 在宽限期（30s）内再次出现 → 视为并发，返回当前有效令牌，不撤销
重放：A 超出宽限期再次出现 → 撤销整个令牌族，后续 B/C 全部 401
```

- 仓储只保存 `sha256(jti)`、familyId、状态、签发/到期/轮换时间、UA 哈希与来源 IP。
- 同一浏览器多标签页同时收到 401 时，前端使用单飞刷新（single-flight）只发一次刷新请求，避免触发重放检测。

## 6. 前端行为

web（Pinia）：

- `restoreSession()`：启动时调用 `/refresh`；401 视为未登录，网络异常进入 `error` 态并提示。
- `signIn / signUp`：调认证服务对应端点，成功后写入用户与 Access Token，并按 `expiresIn` 安排提前 2 分钟的静默刷新。
- `http.ts`：请求拦截器注入 `Authorization`；响应 401 时刷新并重放原请求一次；刷新也失败才触发未授权回调。
- `BroadcastChannel('3d-studio-auth')`：登录/登出在标签页之间同步，静默刷新后广播到期时间让其它标签页重排定时器（不传输令牌）。
- 页面重新可见或获得焦点时：已登录补一次到期检查；未登录则静默探测共享 Cookie，用于感知另一端（大屏）刚完成的登录，探测有 15 秒节流。

监控大屏（React）：

- `useAuth()` 在挂载时静默刷新；未登录只渲染登录面板，登录后进入大屏。
- 查询请求由 `api/token.ts` 提供内存 Access Token；401 时同样单飞刷新后重放一次。
- 登出会撤销令牌族并清除 Cookie；另一端在下一次刷新或醒探测时失败，回到登录页（跨端口不共享 BroadcastChannel）。

## 7. 配置

认证服务（`apps/backend/auth/.env`）：

| 变量                                      | 默认值                                     | 说明                                       |
| ----------------------------------------- | ------------------------------------------ | ------------------------------------------ |
| `PORT` / `HOST`                           | 4020 / 127.0.0.1                           | 监听地址                                   |
| `CORS_ORIGINS`                            | 5173、5174                                 | 允许携带凭证的前端来源                     |
| `COOKIE_DOMAIN` / `COOKIE_SECURE`         | 空 / 生产为 true                           | Refresh Cookie 作用域与 Secure 标记        |
| `ACCESS_TOKEN_TTL_SECONDS`                | 1800                                       | Access Token 有效期                        |
| `REFRESH_TOKEN_TTL_SECONDS`               | 604800                                     | Refresh Token 有效期                       |
| `REFRESH_ROTATE_GRACE_SECONDS`            | 30                                         | 并发刷新宽限期                             |
| `JWT_ISSUER` / `JWT_AUDIENCE` / `JWT_KID` | 3d-studio-auth / 双受众 / 3d-studio-auth-1 | 签发参数                                   |
| `JWT_KEYS_DIR`                            | ./keys                                     | RSA 密钥目录，缺失时首次启动自动生成       |
| `DATA_DIR`                                | ./data                                     | `users.json`、`refresh-sessions.json` 目录 |
| `AUTH_LOGIN_RATE_LIMIT_MAX`               | 10                                         | 15 分钟内登录次数上限                      |
| `AUTH_REGISTER_RATE_LIMIT_MAX`            | 5                                          | 15 分钟内注册次数上限                      |

业务 API 只需验签配置：`JWT_JWKS_URL`、`JWT_ISSUER`、`JWT_AUDIENCE`。
监控 API 对应 `MONITOR_JWT_JWKS_URL`、`MONITOR_JWT_ISSUER`、`MONITOR_JWT_AUDIENCE`，`MONITOR_QUERY_TOKEN` 为空时只接受 JWT。

## 8. 数据迁移

- 旧版本的用户文件（`apps/backend/api/data/users.json`）可直接复制到认证服务 `DATA_DIR`，格式一致。
- 旧服务端会话（`sessions.json`）不再使用，上线后所有用户需要重新登录一次，属于预期变更。
- 旧 SQLite 迁移逻辑现在只迁移项目，不再导入用户与会话。

## 9. 测试覆盖

- `apps/backend/auth/test/auth-api.test.ts`：健康检查、JWKS、注册、重复邮箱、登录失败不泄露账号、缺少 CSRF 头 403、轮换与登出、重放撤销整族。
- `apps/backend/api/test`：无 Token / 错误受众 401、项目与资源按用户隔离。
- `apps/backend/monitor-api/test`：JWT 查询、伪造令牌 401、静态令牌兼容。
- `apps/frontend/web/test/unit`：store 状态机、单飞刷新、401 重放、错误文案。
- `apps/frontend/monitor-dashboard/test`：聚合与对比计算（登录门禁由类型与接口测试保证）。

## 10. 已知限制

- 刷新会话存储在本地 JSON，按单实例设计；多实例部署前需要换成共享存储。
- 暂无邮箱验证、找回密码、修改密码、多因素认证与角色权限（大屏为「登录即可访问」）。
- 不支持第三方 OAuth / OIDC 登录。
