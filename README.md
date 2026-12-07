# 3D Studio · 浏览器端 3D 建模工作区

一个可直接在本地运行的 3D 建模网站：用户注册并登录后，可在浏览器里组合参数化网格、调整对象和材质外观，并将账户、会话和场景保存在本机 JSON 文件。前端 Vue 3 + Element Plus + Three.js，后端 Express + TypeScript，Monorepo 由 Turborepo 管理。

## 功能范围

已实现：

- 添加立方体、球体、圆柱体、平面、圆锥体、圆环、胶囊体、二十面体、十二面体、环面结。
- 参数面板调整形体尺寸、半径、路径与网格细分；参数随对象一起本地保存，旧项目自动使用默认值。
- 通过视口 Gizmo 移动/旋转/缩放对象，也可在属性面板输入精确数值；G/R/S 切换工具模式。
- 点击选中、双击重命名、隐藏/显示、删除；属性面板调整位置、旋转、缩放和颜色。
- 相机旋转/缩放/平移（OrbitControls）、网格与坐标轴开关、一键重置视角。
- 项目保存/读取/删除，列表分页 20/50/100/200（默认 20），保存时记录相机视角。
- 用户注册、登录、登出和会话恢复；服务端 HttpOnly 会话 Cookie、CSRF 校验和登录限流。
- 项目由后端强制按所属用户隔离；未登录无法访问工作区或项目 API。
- 加载态、空场景提示、空选中提示、错误提示，以及 WebGL 不可用时的降级说明。
- 后端统一校验、统一错误结构、结构化请求/错误日志、健康检查。

明确未实现（不作为“已完成”展示）：导入/导出模型文件、撤销重做、多选、雕刻/布尔/网格编辑工具、贴图与云同步。

## 环境要求

- Node.js **>= 22.12**（内置 `node:sqlite` 仅用于兼容旧数据库的一次性迁移）
- pnpm **10.x**（仓库仅提供 `pnpm-lock.yaml`，请勿混用 npm/yarn）
- 现代浏览器（需支持 WebGL；不满足时页面会给出提示而不是白屏）

## 快速开始

```bash
pnpm install
Copy-Item .env.example apps/api/.env
node -e "console.log(require('node:crypto').randomBytes(32).toString('base64'))"
```

将生成的随机值填入 `apps/api/.env` 的 `SESSION_SECRET`，然后启动：

```bash
pnpm dev
```

打开 http://localhost:5173，先注册本地账户再进入建模工作区。前端默认请求 `http://localhost:4000`；接口版本前缀由共享常量 `API_PREFIX` 管理。

单独启动：

```bash
pnpm --filter @3d-studio/api dev     # 仅后端（Node watch + tsx）
pnpm --filter @3d-studio/web dev     # 仅前端（vite）
```

## 常用命令

| 命令                                | 说明                                             |
| ----------------------------------- | ------------------------------------------------ |
| `pnpm dev`                          | Turbo 并行启动前后端                             |
| `pnpm build`                        | 依次构建 shared → api(tsc) → web(vite)           |
| `pnpm lint` / `pnpm lint:fix`       | ESLint 全仓检查/自动修复                         |
| `pnpm typecheck`                    | `tsc --noEmit` + `vue-tsc --noEmit`              |
| `pnpm test`                         | vitest（后端 supertest 接口测试 + 前端单元测试） |
| `pnpm format` / `pnpm format:check` | Prettier 写入/校验                               |
| `pnpm clean`                        | 清理各包 `dist`                                  |

提交时 Husky + lint-staged 只对**暂存文件**执行 `eslint --fix` 与 `prettier --write`。

## 目录结构

```
apps/
  api/                 Express API（modules/auth 与 modules/projects 分层，另含 middleware / common / config / db）
  web/                 Vue 3 工作区（api / components / composables / stores / three / types / utils）
packages/
  shared/              前后端共享的 API 类型与边界常量（唯一契约来源）
skills/
  browser-3d-studio/   项目专属开发规范（SKILL.md）
  apple-design/        基于 Apple HIG 原则整理的 UI/UX 设计 Skill（SKILL.md）
AGENTS.md              AI 编码助手入口，指向上述规范
```

## 项目 Skills

- [`skills/browser-3d-studio/SKILL.md`](./skills/browser-3d-studio/SKILL.md)：所有代码改动前阅读，约束项目架构、API、3D 生命周期与测试。
- [`skills/apple-design/SKILL.md`](./skills/apple-design/SKILL.md)：涉及工作区、控件、布局、色彩、字体或无障碍体验时一并阅读。该文件是依据 Apple 公开 Human Interface Guidelines 独立整理的项目参考，不是 Apple 官方规范；保留本项目主题与 Element Plus 约定，不复制 Apple 专有 UI 或资源。

## API

基础路径 `/api/v1`。除健康检查和 CSRF 引导接口外，其他端点需按下列会话约定调用：

- 先请求 `GET /auth/csrf`；响应会创建匿名服务端会话并返回 CSRF token。
- 注册、登录、登出及项目写入请求必须在 `x-csrf-token` header 中提交当前 token。
- 登录/注册响应及 `GET /auth/me` 返回新的 CSRF token；令牌仅保存在前端内存中。
- 项目 API 需要登录，数据按会话用户 ID 限定。其他用户的项目统一表现为 404。

| 方法   | 路径                     | 说明                                         |
| ------ | ------------------------ | -------------------------------------------- |
| GET    | `/health`                | 健康检查（含本地 JSON 存储可用性）           |
| GET    | `/auth/csrf`             | 初始化匿名会话并获取 CSRF token              |
| POST   | `/auth/register`         | 注册并创建登录会话（邮箱、至少 12 字符密码） |
| POST   | `/auth/login`            | 登录；失败不泄露账号是否存在                 |
| POST   | `/auth/logout`           | 销毁服务端会话并清除 Cookie                  |
| GET    | `/auth/me`               | 恢复当前登录用户                             |
| GET    | `/projects?limit&offset` | 登录后列出当前用户项目                       |
| POST   | `/projects`              | 登录后创建项目，返回 201                     |
| GET    | `/projects/:id`          | 读取当前用户的完整项目                       |
| PUT    | `/projects/:id`          | 更新当前用户项目（只覆盖传入字段）           |
| DELETE | `/projects/:id`          | 删除当前用户项目，返回 204                   |

注册/登录请求体示例：

```json
{
  "email": "modeler@example.test",
  "password": "a-long-local-password"
}
```

取得 `GET /auth/csrf` 返回的 token 后，写入请求须携带 `x-csrf-token: <token>`。注册和登录响应返回 `{ "user": { "id", "email", "createdAt" }, "csrfToken": "..." }`；成功登录后浏览器仅保存 HttpOnly 会话 Cookie。匿名访问项目返回 401，CSRF 校验失败返回 403，重复邮箱返回 409，超出认证频率限制返回 429，跨用户项目访问返回 404。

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

响应头 `x-request-id` 与日志中的 `requestId` 一致，便于定位问题。

## 数据与日志位置

- 场景项目：`apps/api/data/projects/<项目 UUID>.json`，UTF-8、缩进 JSON，可直接用 VS Code 等编辑器查看与修改。
- 用户资料：`apps/api/data/users.json`；密码只保存 bcrypt 哈希，不保存明文。
- 服务端会话：`apps/api/data/sessions.json`；会话 ID、Cookie 会话内容和 CSRF token 仅由后端读取，不会发到浏览器持久存储或写入日志。
- 日志：`apps/api/logs/api.log`（开发环境同时以 `pino-pretty` 输出到终端）
- 这些文件和日志都已被 `.gitignore` 忽略，**不会进入版本控制**；`users.json` 与 `sessions.json` 含有敏感认证信息，不要分享或手动改写。
- 首次启动新版 API 时，旧 SQLite 中的用户、会话与场景会迁移到 JSON；全部导入成功后旧数据库会移入 `apps/api/data/legacy-sqlite-backup/`，不再被应用使用。迁移失败会中止启动并保留原数据库。首次升级前建议停止旧服务并备份整个 `apps/api/data` 目录。

场景 JSON 包含 `formatVersion`、`id`、`userId`、名称、描述、对象、相机和时间戳。可在 API 停止时编辑场景文件，修改后重启；不要更改文件名、项目 ID 或所属用户 ID。格式不合法或违反场景约束的文件会明确报错，不会被静默清空。

修改位置（复制 `.env.example` 到 `apps/api/.env` 后调整）：

```dotenv
DATA_DIR=./data          # JSON 与旧数据库备份目录，相对 apps/api 或绝对路径
DB_FILE_NAME=3d-studio.db # 仅用于查找待迁移的旧数据库
LOG_DIR=./logs
LOG_LEVEL=info
LOG_TO_FILE=true
PORT=4000
CORS_ORIGIN=http://localhost:5173
SESSION_SECRET=<至少 32 个随机字节>
TRUST_PROXY_HOPS=0
REQUEST_BODY_LIMIT=1mb
REQUEST_TIMEOUT_MS=15000
```

`SESSION_SECRET` 必须设置为至少 32 个随机字节；不要复用示例占位值或提交真实密钥。通过可信反向代理部署 HTTPS 时，可将 `TRUST_PROXY_HOPS` 设为实际代理跳数（常见为 `1`），不要在直连公网场景盲目信任转发头。

前端接口地址通过 `apps/web/.env` 的 `VITE_API_BASE_URL` 覆盖（只填服务地址，不要带 `/api/v1`；默认已指向本地 4000 端口）。

## 技术决策说明

1. **`@use/vue` 不存在**：npm 上该包名返回 404。Vue 3 对应的官方组合式工具库是 `@vueuse/core@15`，本项目使用后者。
2. **本地数据使用 JSON 文件**：项目分别存入 `projects/<UUID>.json`，账户存入 `users.json`，服务端会话存入 `sessions.json`。内置 `node:sqlite` 只在升级时读取旧数据库并归档，不再用于运行时读写。
3. **共享契约集中到 `packages/shared`**：避免前端与后端各自维护一份 `Project` 类型导致字段漂移；该包先构建再被两个应用消费（Turbo 的 `dependsOn: ["^build"]` 保证顺序）。
4. **Element Plus 全量引入**：MVP 阶段优先保证稳定与可调试性，暂不引入按需加载插件；构建产物因此偏大（gzip 约 500 kB），后续可改为按需引入。
5. **本地身份认证**：密码使用 bcrypt 哈希；会话由本地 JSON Session Store 持久化，Cookie 使用 HttpOnly/SameSite，生产环境启用 Secure；写操作校验会话绑定的 CSRF token。登录和注册共享 IP 限流，项目查询始终按用户 ID 授权。
6. **日志双写**：`pino.multistream` 同时写终端与文件，`redact` 屏蔽 `authorization`/`cookie`，并在错误中间件里只记录摘要，不落请求体、密码、Cookie、令牌或会话 ID。

## 项目专属 Skill

- 路径：`skills/browser-3d-studio/SKILL.md`（YAML frontmatter + Markdown 正文，可直接被 AI 编码任务读取）
- 用途：固化技术栈约束、Vue 与 API 契约、Express Java 风格模块分层、认证/会话安全、项目所有权、3D 生命周期、持久化与日志规范、无障碍与样式规则、测试要求与禁止事项。
- 使用方式：
  - 人工：改动前先读该文件，作为代码评审基线。
  - AI 助手：从 `AGENTS.md` 进入，或在会话中显式引用该路径；WorkBuddy 可将其放入项目级技能目录供自动加载。
- 维护：规范与实现冲突时以 Skill 为准并同步修正代码；规范演进时先改 Skill，再改代码。

## 质量校验

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

后端使用 supertest 覆盖认证/CSRF/限流/会话 Cookie、跨用户项目隔离、旧数据库迁移及项目 CRUD 和输入验证；前端覆盖认证状态、CSRF 请求头、场景 store、向量与变换工具和 Axios 错误归一化。

## 已知限制

- 单个场景最多 200 个对象（前后端同时限制），超出时前端给出提示。
- 保存为整体覆盖式更新，没有冲突检测与版本历史；多人同时编辑同一项目会以最后写入为准。
- 用户账户仅在本机 JSON 文件中管理；没有密码重置、多因素认证或云同步功能。
- JSON 本地存储面向单个 API 进程，不要让多个 API 实例同时共享同一个 `DATA_DIR`。
- 旋转以欧拉角（角度）存储，未做万向锁处理，适合基础摆放而非精确建模。
- 移动端可基本操作，但属性面板与对象列表在窄屏下改为纵向堆叠，未做触屏手势优化。
- `node:sqlite` 为实验 API，仅用于旧数据迁移；Node 大版本升级后需重新验证迁移。
