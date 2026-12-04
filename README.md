# 3D Studio · 浏览器端 3D 建模工作区

一个可直接在本地运行的 3D 建模网站 MVP：在浏览器里添加基础几何体，选中后调整位置/旋转/缩放/颜色，把场景保存到本机并随时重新载入。前端 Vue 3 + Element Plus + Three.js，后端 Express + SQLite，Monorepo 由 Turborepo 管理。

## 功能范围

已实现：

- 添加立方体、球体、圆柱体、平面；点击选中、双击重命名、隐藏/显示、删除。
- 属性面板编辑位置、旋转（角度）、缩放、颜色，UI 与 3D 场景保持同步。
- 相机旋转/缩放/平移（OrbitControls）、网格与坐标轴开关、一键重置视角。
- 项目保存/读取/删除，列表分页 20/50/100/200（默认 20），保存时记录相机视角。
- 加载态、空场景提示、空选中提示、错误提示，以及 WebGL 不可用时的降级说明。
- 后端统一校验、统一错误结构、结构化请求/错误日志、健康检查。

明确未实现（不作为“已完成”展示）：导入/导出模型文件、撤销重做、多选、材质/贴图、登录与云同步。

## 环境要求

- Node.js **>= 22.12**（使用内置 `node:sqlite`，需 22 及以上）
- pnpm **10.x**（仓库仅提供 `pnpm-lock.yaml`，请勿混用 npm/yarn）
- 现代浏览器（需支持 WebGL；不满足时页面会给出提示而不是白屏）

## 快速开始

```bash
pnpm install      # 安装全部 workspace 依赖
pnpm dev          # 同时启动 API(端口 4000) 与 Web(端口 5173)
```

打开 http://localhost:5173 即可开始建模。前端默认请求 `http://localhost:4000`，接口路径由共享常量 `API_PREFIX` 拼成 `/api/v1/projects`。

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
  api/                 Express API（routes / controllers / services / dto / models / repositories / db / middleware / common / config）
  web/                 Vue 3 工作区（api / components / composables / stores / three / types / utils）
packages/
  shared/              前后端共享的 API 类型与边界常量（唯一契约来源）
skills/
  browser-3d-studio/   项目专属开发规范（SKILL.md）
AGENTS.md              AI 编码助手入口，指向上述规范
```

## API

基础路径 `/api/v1`：

| 方法   | 路径                     | 说明                       |
| ------ | ------------------------ | -------------------------- |
| GET    | `/health`                | 健康检查（含数据库连通性） |
| GET    | `/projects?limit&offset` | 项目列表（按更新时间倒序） |
| POST   | `/projects`              | 创建项目，返回 201         |
| GET    | `/projects/:id`          | 读取完整项目               |
| PUT    | `/projects/:id`          | 部分更新（只覆盖传入字段） |
| DELETE | `/projects/:id`          | 删除，返回 204             |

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

- 数据库：`apps/api/data/3d-studio.db`（WAL 模式，首次启动自动建表并写入 `PRAGMA user_version`）
- 日志：`apps/api/logs/api.log`（开发环境同时以 `pino-pretty` 输出到终端）
- 两者都已被 `.gitignore` 忽略，**不会进入版本控制**

修改位置（复制 `.env.example` 到 `apps/api/.env` 后调整）：

```dotenv
DATA_DIR=./data          # 相对 apps/api 或绝对路径
DB_FILE_NAME=3d-studio.db
LOG_DIR=./logs
LOG_LEVEL=info
LOG_TO_FILE=true
PORT=4000
CORS_ORIGIN=http://localhost:5173
REQUEST_BODY_LIMIT=1mb
REQUEST_TIMEOUT_MS=15000
```

前端接口地址通过 `apps/web/.env` 的 `VITE_API_BASE_URL` 覆盖（只填服务地址，不要带 `/api/v1`；默认已指向本地 4000 端口）。

## 技术决策说明

1. **`@use/vue` 不存在**：npm 上该包名返回 404。Vue 3 对应的官方组合式工具库是 `@vueuse/core@15`，本项目使用后者。
2. **持久化使用 Node 内置 `node:sqlite`**：`better-sqlite3` 在本机缺少预编译产物且没有 Visual Studio C++ 工具链，安装直接失败。内置模块是同一 SQLite 引擎、零原生编译、无需额外依赖；代价是 API 仍标记为实验特性（启动时会打印 `ExperimentalWarning`），升级 Node 前需回归一次数据库相关测试。
3. **共享契约集中到 `packages/shared`**：避免前端与后端各自维护一份 `Project` 类型导致字段漂移；该包先构建再被两个应用消费（Turbo 的 `dependsOn: ["^build"]` 保证顺序）。
4. **Element Plus 全量引入**：MVP 阶段优先保证稳定与可调试性，暂不引入按需加载插件；构建产物因此偏大（gzip 约 500 kB），后续可改为按需引入。
5. **日志双写**：`pino.multistream` 同时写终端与文件，`redact` 屏蔽 `authorization`/`cookie`，并在错误中间件里只记录摘要，不落请求体。

## 项目专属 Skill

- 路径：`skills/browser-3d-studio/SKILL.md`（YAML frontmatter + Markdown 正文，可直接被 AI 编码任务读取）
- 用途：固化技术栈约束、目录边界、组件/API/状态约定、3D 生命周期、持久化与日志规范、无障碍与样式规则、测试要求与禁止事项。
- 使用方式：
  - 人工：改动前先读该文件，作为代码评审基线。
  - AI 助手：从 `AGENTS.md` 进入，或在会话中显式引用该路径；WorkBuddy 可将其放入项目级技能目录供自动加载。
- 维护：规范与实现冲突时以 Skill 为准并同步修正代码；规范演进时先改 Skill，再改代码。

## 质量校验

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build
```

后端使用 supertest 覆盖创建/列表/读取/更新/删除、字段校验、未知字段、非法 JSON、分页越界与 404 分支；前端覆盖向量与变换工具、Pinia store 行为、Axios 错误归一化。

## 已知限制

- 单个场景最多 200 个对象（前后端同时限制），超出时前端给出提示。
- 保存为整体覆盖式更新，没有冲突检测与版本历史；多人同时编辑同一项目会以最后写入为准。
- 旋转以欧拉角（角度）存储，未做万向锁处理，适合基础摆放而非精确建模。
- 移动端可基本操作，但属性面板与对象列表在窄屏下改为纵向堆叠，未做触屏手势优化。
- `node:sqlite` 为实验 API，Node 大版本升级后需重新验证迁移与读写。
