# Turbo 3D Studio · 浏览器 3D 建模与可观测性监控

一个 pnpm workspace + Turborepo 管理的 Monorepo，包含两套相互隔离、可独立运行的子系统：

1. **3D 建模工作区**（业务系统）：用户注册登录后，在浏览器里组合参数化网格、调整对象与材质外观，并把账户、会话和场景保存在本机。前端 Vue 3 + Element Plus + Three.js，后端 Express + TypeScript。
2. **可观测性监控**（监控系统）：面向研发的遥测采集、上报、存储与可视化。浏览器 SDK 采集前端事件，监控后端接收落盘，React 大屏做聚合展示。监控与业务**完全隔离**（独立存储、独立配置、独立日志目录、独立凭据）。

## 模块一览

### 应用（apps）

| 目录                              | 包名                           | 技术栈                          | 默认端口 | 定位                                   |
| --------------------------------- | ------------------------------ | ------------------------------- | -------- | -------------------------------------- |
| `apps/frontend/web`               | `@3d-studio/web`               | Vue 3 + Element Plus + Three.js | 5173     | 3D 建模前端工作区                      |
| `apps/frontend/monitor-dashboard` | `@3d-studio/monitor-dashboard` | React 18 + antd + ECharts       | 5174     | 监控大屏（消费真实 monitor-api 数据）  |
| `apps/backend/auth`               | `@3d-studio/auth`              | Express 5 + TypeScript + jose   | 4020     | 独立认证服务（注册、登录、刷新、JWKS） |
| `apps/backend/api`                | `@3d-studio/api`               | Express 5 + TypeScript          | 4000     | 业务后端（项目、资源，只做 JWT 验签）  |
| `apps/backend/monitor-api`        | `@3d-studio/monitor-api`       | Express 5 + TypeScript          | 4010     | 独立遥测后端（上报、落盘、只读查询）   |

### 公共包（packages）

| 目录                    | 包名                      | 定位                                                     |
| ----------------------- | ------------------------- | -------------------------------------------------------- |
| `packages/shared`       | `@3d-studio/shared`       | 前后端共享 API 类型与边界常量（**契约唯一来源**）        |
| `packages/utils`        | `@3d-studio/utils`        | 跨应用通用工具：日期/时间格式化、Node 文件读写、通用常量 |
| `packages/monitor-sdk`  | `@3d-studio/monitor-sdk`  | 浏览器遥测 SDK（零框架依赖，不读取业务会话）             |
| `packages/monitor-node` | `@3d-studio/monitor-node` | 后端遥测 SDK，嵌入业务 Node 服务采集服务端异常与耗时     |
| `packages/auth-jwt`     | `@3d-studio/auth-jwt`     | JWT 签发/验签与 JWKS 缓存（认证服务、API、监控共用）     |

## 环境要求

- Node.js **>= 22.12**（`node:sqlite` 仅用于旧数据库的一次性迁移）
- pnpm **10.x**（仓库锁定 `pnpm@10.15.0`，仅提供 `pnpm-lock.yaml`，勿混用 npm/yarn）
- 现代浏览器（`apps/web` 需支持 WebGL；不满足时页面给出提示而非白屏）

## 快速开始

```bash
pnpm install
Copy-Item .env.example apps/backend/auth/.env
Copy-Item .env.example apps/backend/api/.env
```

认证服务的 RSA 密钥在首次启动时自动生成到 `apps/backend/auth/keys/`（已加入 .gitignore），无需手工配置。随后启动全部服务：

```bash
pnpm dev
```

打开 http://localhost:5173，先注册本地账户再进入建模工作区。

### 单独启动某个服务

```bash
pnpm --filter @3d-studio/auth dev              # 认证服务（Node watch + tsx）
pnpm --filter @3d-studio/api dev               # 业务后端
pnpm --filter @3d-studio/web dev               # 3D 前端（vite）
pnpm --filter @3d-studio/monitor-api dev       # 监控后端
pnpm --filter @3d-studio/monitor-dashboard dev # 监控大屏（vite）
```

### 服务与端口

| 服务     | 地址                  | 说明                                                          |
| -------- | --------------------- | ------------------------------------------------------------- |
| 业务前端 | http://localhost:5173 | 3D 建模工作区                                                 |
| 监控大屏 | http://localhost:5174 | React 监控大屏（登录状态与建模工作区共享）                    |
| 认证服务 | http://localhost:4020 | 健康检查 `/health`，JWKS `/api/v1/auth/.well-known/jwks.json` |
| 业务后端 | http://localhost:4000 | 健康检查 `/health`，OpenAPI `/api/v1/openapi.json`            |
| 监控后端 | http://127.0.0.1:4010 | OpenAPI `/openapi.json`，上报 `/api/v1/events`                |

## 常用命令

| 命令                                | 说明                                                         |
| ----------------------------------- | ------------------------------------------------------------ |
| `pnpm dev`                          | Turbo 并行启动所有服务                                       |
| `pnpm build`                        | 依次构建 shared → api/monitor-api(tsc) → web/dashboard(vite) |
| `pnpm lint` / `pnpm lint:fix`       | ESLint 全仓检查 / 自动修复                                   |
| `pnpm typecheck`                    | 各包 `tsc --noEmit` + `vue-tsc --noEmit`                     |
| `pnpm test`                         | 后端 supertest 接口测试 + 前端 vitest 单元测试               |
| `pnpm format` / `pnpm format:check` | Prettier 写入 / 校验                                         |
| `pnpm clean`                        | 清理各包 `dist`                                              |

提交时 Husky + lint-staged 只对**暂存文件**执行 `eslint --fix` 与 `prettier --write`。

## 目录结构

```
apps/
  frontend/
    web/               Vue 3 建模工作区（pages / components / composables / stores / three / types / utils）
    monitor-dashboard/ React 监控大屏（hooks 收敛逻辑，组件仅编排）
  backend/
    auth/              独立认证服务（注册、登录、刷新、登出、JWKS）
    api/               业务 API（modules/projects 分层，只做 JWT 验签）
    monitor-api/       独立遥测 API（独立配置、存储、日志与查询凭据）
packages/
  shared/              前后端共享 API 类型与边界常量（唯一契约来源）
  auth-jwt/            JWT 签发/验签与 JWKS 缓存
  utils/               跨应用通用工具与常量（含 ./node 子入口）
  monitor-sdk/         独立浏览器遥测 SDK
docs/                  架构、API、3D 文件、监控与运维文档
deploy/                Docker Compose + nginx 部署示例
scripts/               clean 等仓库级脚本
AGENTS.md              AI 编码助手统一入口，指向工程规范
```

## 认证与业务 API 概览

认证服务基础路径 `/api/v1/auth`，业务 API 基础路径 `/api/v1`。

- 认证服务签发 Access Token（JWT RS256，默认 30 分钟）与 HttpOnly Refresh Cookie（默认 7 天）。
- 业务 API 与监控 API 从认证服务的 JWKS 拉取公钥验签，不再维护服务端会话。
- 前端把 Access Token 放在 `Authorization` 头（值已含 `Bearer ` 前缀）调用业务接口，内存保存、不写 Web Storage。
- 业务数据按 JWT 的 `sub` 隔离；其他用户的项目统一表现为 404。

| 方法 | 路径（认证服务）                     | 说明                                     |
| ---- | ------------------------------------ | ---------------------------------------- |
| GET  | `/health`                            | 健康检查（含本地 JSON 存储可用性）       |
| POST | `/api/v1/auth/register`              | 注册并建立会话（邮箱、至少 12 字符密码） |
| POST | `/api/v1/auth/login`                 | 登录；失败不泄露账号是否存在             |
| POST | `/api/v1/auth/refresh`               | 轮换 Refresh Token 并返回新 Access Token |
| POST | `/api/v1/auth/logout`                | 撤销令牌族并清除 Cookie                  |
| GET  | `/api/v1/auth/me`                    | 返回当前登录用户                         |
| GET  | `/api/v1/auth/.well-known/jwks.json` | 公钥集，供业务/监控 API 验签             |

| 方法   | 路径（业务 API）                    | 说明                                                    |
| ------ | ----------------------------------- | ------------------------------------------------------- |
| GET    | `/health`                           | 健康检查（含本地 JSON 存储可用性）                      |
| GET    | `/openapi.json`                     | 当前业务 API 的 OpenAPI 文档                            |
| GET    | `/projects?limit&offset`            | 登录后列出当前用户项目（支持 public 范围）              |
| POST   | `/projects`                         | 登录后创建项目，返回 201                                |
| GET    | `/projects/:id`                     | 读取当前用户的完整项目                                  |
| PUT    | `/projects/:id`                     | 更新当前用户项目（只覆盖传入字段）                      |
| DELETE | `/projects/:id`                     | 删除当前用户项目，返回 204                              |
| POST   | `/projects/:id/assets`              | 上传有效 GLB/PNG/JPEG 二进制资源（项目所有者）          |
| GET    | `/projects/:id/assets/:assetId`     | 下载当前项目资源（项目所有者）                          |
| POST   | `/projects/:id/generations`         | 校验三张视图并创建任务（当前失败：未配置真实 Provider） |
| GET    | `/projects/:id/generations/:taskId` | 查询该项目的生成任务状态                                |

错误统一结构（4xx/5xx）：

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "请求参数校验失败",
    "details": [{ "path": "objects.0.color", "message": "颜色必须是 #RRGGBB 格式" }],
    "requestId": "6f1c...-e9"
  }
}
```

## 监控服务

监控子系统与业务系统完全隔离，需单独配置后启动。

```bash
Copy-Item apps/backend/monitor-api/.env.example apps/backend/monitor-api/.env
Copy-Item apps/frontend/monitor-dashboard/.env.example apps/frontend/monitor-dashboard/.env
```

monitor-api 默认从认证服务拉取公钥校验大屏的 Access Token；只有脚本 / CI 仍需要静态令牌时才填写 `MONITOR_QUERY_TOKEN`（至少 32 字符随机值）。

- 浏览器 SDK 仅在 Web 环境显式设置 `VITE_MONITOR_ENABLED=true` 和 `VITE_MONITOR_API_BASE_URL` 时才启动，默认关闭；不读取业务会话，API 自动采集默认关闭。
- 上报端点 `POST /api/v1/events` 免凭证（仅限流），查询端点 `GET /api/v1/events` 与聚合端点 `GET /api/v1/aggregate` 需要认证服务签发的 Access Token（或可选的静态令牌）。
- 大屏头部菜单可切换「概览 / 前端错误 / 后端错误」，错误行点击后查看高亮堆栈；多维分布（浏览器/设备/页面/错误类型）、慢接口排行与环比对比均由服务端聚合接口计算。
- 业务后端可嵌入 `@3d-studio/monitor-node` 采集服务端异常、慢请求与进程指标，事件标记 `source: 'backend'`。
- 事件按 UTC 日期分片写入 `events.jsonl`，支持按日期范围 + category + source + app 过滤分页，并按保留天数过期清理。
- 详细配置见 [`docs/monitoring.md`](./docs/monitoring.md)，目标架构演进见 [`docs/monitor-architecture.md`](./docs/monitor-architecture.md)。

## 数据与日志位置

- 场景项目：`apps/backend/api/data/projects/<项目 UUID>.json`，UTF-8 缩进 JSON，可直接查看与修改。
- 模型与参考图片：`apps/backend/api/data/assets/<项目 UUID>/<资源 UUID>.(glb|png|jpeg)`；删除项目会清理该项目资源及任务记录。
- 用户资料：`apps/backend/auth/data/users.json`；密码只保存 bcrypt 哈希，不保存明文。
- 刷新会话：`apps/backend/auth/data/refresh-sessions.json`；只保存 jti 哈希与状态，不保存令牌原文。
- JWT 密钥：`apps/backend/auth/keys/`，首次启动自动生成，权限 0600。
- 旧数据迁移：把旧 `users.json` 复制到 `apps/backend/auth/data/` 后，执行 `pnpm --filter @3d-studio/api migrate:claim-projects apps/backend/auth/data/users.json`，把无主项目归属给最早注册的用户（幂等）。
- 业务日志：`apps/backend/api/logs/<type>/<type>-YYYY-MM-DD[.rotation].log`，按 UTC 日期分为 `app`、`access`、`error`、`security`；认证服务日志同构，位于 `apps/backend/auth/logs/`。
- 监控数据与日志：`apps/backend/monitor-api/data/`、`apps/backend/monitor-api/logs/`，与业务目录完全独立。
- 这些数据和日志已被 `.gitignore` 忽略，**不会进入版本控制**；用户、会话与密钥文件含敏感信息，勿分享或手动改写。

## 工程规范与 Skill

- 统一入口：改动代码前先读 [`AGENTS.md`](./AGENTS.md)，其指向项目工程规范。
- 技术栈 Skill（ant-design-charts、ant-design-vue、echarts、element-plus、vue3、vueuse）以工具目录副本形式维护于 `.claude/skills`、`.trae/skills`、`.workbuddy/skills`，需保持同步。
- 约束要点：类型就近（`type.ts` / `types/`）、常量就近（`constant.ts`）、组件零业务逻辑（逻辑收敛到 `hooks/`）、API 契约唯一来源 `packages/shared`、后端分层（Routes/Controllers/Services/Repositories）、提交前通过 lint/typecheck/test/build。

## 已知限制

**3D 建模（业务系统）**

- 仅支持自包含 glTF 2.0 二进制 `.glb` 导入，单文件上限 20 MB，最多 1,000 个网格、5,000 个节点和 1,000 万 accessor 元素；不支持外部纹理、`.gltf` JSON+资源组、OBJ 或 STL。
- 三视图图片需为 PNG/JPEG，每张上限 10 MB、宽高不超过 4,096 像素；每项目最多 500 个文件资源。
- 单个场景最多 200 个对象（前后端同时限制）。
- 保存为整体覆盖式更新，无冲突检测与版本历史；多人同时编辑以最后写入为准。
- 用户账户仅在本机 JSON 文件管理，无密码重置、多因素认证或云同步。
- 本地 JSON 存储面向单个 API 进程，勿让多个 API 实例共享同一 `DATA_DIR`。
- 旋转以欧拉角（角度）存储，未做万向锁处理，适合基础摆放而非精确建模。
- 移动端可基本操作，未做触屏手势优化。
- 三视图 AI 重建当前未接入真实生成服务：提交会记录为失败并说明未配置，不会伪造结果。
- 默认汽车项目在用户项目数为 0 时由 `GET /projects` 幂等创建；删除全部项目后再次读取会重新创建。

**监控（监控系统）**

- 监控 API 查询窗口上限 31 天，超出范围返回错误。
- 浏览器 SDK 默认关闭，需显式设置 `VITE_MONITOR_ENABLED=true` 才采集上报。
- `monitor-dashboard` 需要先登录（与建模工作区同一账号），再配置 `VITE_MONITOR_API_BASE_URL` 才能读到真实数据。
- `packages/monitor-node` 已实现，但需在 `apps/backend/api/.env` 设置 `MONITOR_NODE_ENABLED=true` 与 `MONITOR_API_BASE_URL` 才会启用；默认关闭。
- 监控大屏的 source map 反解与阈值告警尚未实现，见 [`docs/monitor-architecture.md`](./docs/monitor-architecture.md)。

## 技术决策说明

1. **本地数据使用 JSON 文件**：项目、账户、会话分别存为 JSON；内置 `node:sqlite` 只在升级时读取旧数据库并归档，不用于运行时读写。
2. **共享契约集中到 `packages/shared`**：避免前后端各自维护类型导致字段漂移；该包先构建再被消费（Turbo 的 `dependsOn: ["^build"]` 保证顺序）。
3. **Element Plus 全量引入**：MVP 阶段优先稳定与可调试，暂不按需加载；构建产物偏大（gzip 约 500 kB），后续可改为按需引入。
4. **独立认证服务 + JWT 双 Token**：bcrypt 哈希密码；Access Token 30 分钟只存内存，Refresh Token 走 HttpOnly Cookie 并每次轮换；web 与大屏共享 Cookie 实现 SSO；刷新/登出用自定义头 + Origin 白名单防 CSRF。
5. **日志双写**：`pino.multistream` 同时写终端与文件，`redact` 屏蔽 `authorization`/`cookie`，错误中间件只记摘要，不落请求体、密码、Cookie、令牌或会话 ID。
6. **监控隔离**：监控与业务使用独立数据目录、日志目录、配置与查询凭据，不依赖业务数据库、会话或私有模块。

## 质量校验

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

后端用 supertest 覆盖认证服务的注册/登录/刷新轮换/重放撤销/CSRF 头、业务 API 的 Token 验签与跨用户项目隔离、监控 API 的 JWT 与静态令牌，以及项目 CRUD 和输入验证；前端覆盖认证状态机、单飞刷新与 401 重放、场景 store、向量与变换工具和 Axios 错误归一化。
