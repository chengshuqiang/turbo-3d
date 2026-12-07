---
name: browser-3d-studio
description: 浏览器端 3D 建模网站（Vue 3 + Element Plus + Three.js + Express + Turborepo）的项目专属开发规范。当需要在本仓库新增功能、修改场景/对象/项目相关代码、调整 API 契约、补充测试或排查 3D 生命周期问题时使用。
---

# 浏览器端 3D 建模工作区 · 项目规范

本文件是本仓库的**唯一工程规范来源**。任何 AI 编码任务或人工改动都应先读本文件，再动代码。
规范与代码冲突时，以本文件为准并同步修正代码；规范需要演进时，先改本文件。

## 1. 适用场景

- 新增/修改建模工作区功能（几何体、变换、外观、对象列表、项目库）。
- 调整前后端 API 契约、数据模型、校验规则。
- 排查 Three.js 渲染、拾取、资源释放、窗口尺寸变化问题。
- 补充单元测试、调整 lint/format/typecheck 配置。

不适用：与建模无关的营销页、云端同步。

## 2. 技术栈约束（不可擅自替换）

| 层       | 选型                                      | 约束                                                                                                                                                                              |
| -------- | ----------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Monorepo | Turborepo 2 + pnpm workspace              | 只允许一个锁文件 `pnpm-lock.yaml`，禁止 npm/yarn 混用                                                                                                                             |
| 前端     | Vue 3.5 + TypeScript + Vite               | 组合式 API + `<script setup>`，禁止 Options API 新代码                                                                                                                            |
| UI       | Element Plus + `@element-plus/icons-vue`  | 全量引入已配置，组件按需在 SFC 中局部引入图标                                                                                                                                     |
| 状态     | Pinia（setup store）                      | 一个领域一个 store，禁止在组件里用 `reactive` 复制业务状态                                                                                                                        |
| 工具库   | `@vueuse/core`                            | 注意：**不是** `@use/vue`（该包不存在）                                                                                                                                           |
| 3D       | three + OrbitControls + TransformControls | 仅通过 `src/three/*` 与 `use-scene-viewport` 访问，组件禁止直接 `new THREE.*`                                                                                                     |
| 后端     | Express 5 + TypeScript                    | 保持 Node.js 技术栈；按 `modules/<module>` 划分 routes / controllers / services / repositories / dto / models，并共享 middleware / common / config / db；开发 `tsx`，构建用 `tsc` |
| 持久化   | 本地 JSON 文件                            | 用户、会话和场景项目分别保存为 JSON；SQLite 只用于旧数据的一次性迁移，不引入需要原生编译的数据库驱动                                                                              |
| 日志     | pino + pino-pretty                        | **不用 pino-http**（NodeNext 下类型不可调用），访问日志由 `middleware/request-logger.ts` 输出                                                                                     |
| 校验     | zod                                       | 所有外部输入必须经 schema 校验，禁止信任 `req.body`                                                                                                                               |

## 3. 项目结构

```
apps/web                  Vue 前端（唯一 UI 入口）
  src/api                 Axios 实例、认证/项目接口、错误归一化
  src/components          纯展示/交互组件（不直接调用 API）
  src/composables         异步流程与 Three.js 生命周期（“hooks”层）
  src/stores              Pinia 领域状态
  src/three               Three.js 封装（参数化几何体工厂、SceneManager、TransformControls）
  src/types               所有共享/复用 TS 类型
  src/utils               纯函数工具（可单测）
  src/constant.ts         前端常量（禁止硬编码魔法数字）
apps/api                  Express API
  src/modules/auth        用户、会话与认证分层模块
  src/modules/projects    项目所有权与场景 CRUD 分层模块
    routes                仅声明 URL、Controller 与中间件顺序
    controllers           HTTP 边界转换与响应，不直接读写存储
    services              业务流程与授权，不依赖 Express Request/Response
    repositories          JSON 场景文件与认证数据访问
    dto                   输入校验与响应字段控制
    models                持久化 Entity，不作为 API DTO 返回
  src/routes              API 版本路由汇总
  src/db                  旧 SQLite 数据的一次性迁移
  src/middleware          会话身份、CSRF、错误与 404 处理
  src/common              常量、业务错误、校验公共工具
  src/config              环境变量解析与校验
  src/app.ts / server.ts  应用装配与服务启动/关闭
  test/                   supertest 接口测试
packages/shared           **API 契约唯一来源**（类型 + 边界常量）
skills/                   项目专属规范（本文件）
```

新增文件必须落在既有分层内，不得在 `apps/web/src` 顶层新增散装脚本。

## 4. 类型与常量约定

1. **API 契约只在 `packages/shared` 定义**。前端不得自行声明一份 `Project`，后端不得声明另一份。
2. 前端复用类型放 `apps/web/src/types/index.ts`；后端内部类型放 `apps/api/src/types/index.ts`。
3. 所有常量进 `constant.ts`：数值边界、颜色、超时、尺寸、文案。**禁止魔鬼数字**。
4. 跨端一致的边界（分页、名称长度、缩放范围、颜色正则）必须来自 `@3d-studio/shared`。
5. 禁止无说明的 `any`；外部数据先 `unknown` 再校验/窄化。

## 5. API 约定

- 前缀固定 `/api/v1`（`API_PREFIX`），资源为 `/projects`。
- 端点：
  - `GET /health` → `HealthResponse`
  - `GET /auth/csrf`、`GET /auth/me` → 会话状态与 CSRF token
  - `POST /auth/register`、`POST /auth/login`、`POST /auth/logout`
  - `GET /projects?limit&offset` → `ProjectListResponse`
  - `POST /projects` → 201 + `Project`
  - `GET /projects/:id` → `Project`
  - `PUT /projects/:id` → `Project`（部分更新语义：只覆盖传入字段）
  - `DELETE /projects/:id` → 204
- 除健康检查和 CSRF 引导外，项目端点均须经过服务端会话认证；项目查询和变更必须限定 `authenticatedUserId`。
- 非安全 HTTP 方法校验会话绑定的 `x-csrf-token`；前端只在内存保存 CSRF token。
- 登录失败文案不得区分不存在的邮箱和错误密码；注册/登录均应用合理 IP 限流。
- 错误响应统一为 `ApiErrorBody`：`{ error: { code, message, details?, requestId? } }`。
- 校验失败返回 400 + `VALIDATION_ERROR` + 最多 10 条 `details`；未知字段按严格对象拒绝。
- 分页：`limit` 取值 1–200，默认 20；列表按 `updated_at` 倒序。
- 新增端点时必须同步：shared 类型 → DTO/schema → route → controller → service → repository → 前端 `project-api.ts` → 测试。
- Routes 仅映射路径和中间件；Controller 不读写存储；Service 不接收 Express 对象；Repository 集中持久化访问。
- DTO 必须显式选择公开字段；严禁将 User Entity、密码哈希、Session 或内部数据库字段直接返回。

### 认证与会话

- 密码使用 bcrypt 安全哈希；密码不得明文持久化或出现在日志/错误中。
- 使用服务端 JSON Session Store；禁止生产环境 MemoryStore，登出必须销毁服务端会话。
- Cookie 使用 HttpOnly、SameSite=Lax；生产环境 Secure。反向代理仅通过明确配置的 `TRUST_PROXY_HOPS` 信任。
- Cookie/会话 ID、CSRF token、密码及密码哈希不得写入日志；认证凭据及 CSRF token 不得写入 localStorage/sessionStorage。
- Session secret 必须从环境变量加载，至少 32 个随机字节；不提供可部署的默认密钥。
- 用户项目访问控制由后端强制执行；其他用户的项目不得通过响应区分其是否存在。
- SQLite 用户、会话和项目迁移到 JSON 文件时必须校验并完整写入，再将旧数据库归档；若旧项目没有 owner，由首个注册用户认领。

## 6. 状态管理约定

- `useProjectStore` 是场景状态的**唯一来源**：`objects / selectedId / projectId / projectName / camera / isDirty`。
- `useAuthStore` 持有当前用户、认证状态和内存 CSRF token；不得持久化认证状态，页面启动必须先恢复服务端会话再挂载建模工作区。
- 数据流单向：`store → props → SceneViewport watcher → SceneManager`。
  3D 层上报对象选择与 Gizmo 拖动结束后的完整变换；数值面板和 Gizmo 最终都经由 Pinia 更新场景状态。
  拖动期间由 Three.js 管理临时变换，结束后一次性提交，避免每帧同步造成 Gizmo 抖动。
- 所有会改变持久化结果的操作（增删改、变换、颜色、可见性）必须置 `isDirty = true`。
- **相机脏判定以“默认视角”为基准**：`camera === null` 表示仍在默认视角，`setCameraState` 用
  `utils/camera.ts` 的 `createDefaultCameraState()` 兜底比较，并按 `CAMERA_STATE_PRECISION` 收敛浮点长尾。
  否则 OrbitControls 初始化/阻尼收敛时的自动上报（如 `7.000000000000001`）会让空场景一打开就“未保存”。
- 默认视角是 `CAMERA_DEFAULT_POSITION / CAMERA_DEFAULT_TARGET`；重置视角后要把相机状态同步回 store，
  但不必等号置脏——与基准相同就不会标记。
- 异步流程（保存/载入/删除/分页）放在 `composables/use-project-library.ts`，组件不直接调 Axios。
- 请求地址只允许出现在 `src/api/http.ts`（来自 `VITE_API_BASE_URL`），禁止在组件写 URL。

## 7. 3D 场景生命周期（强制）

1. `SceneManager` 由 `useSceneViewport` 创建，`onBeforeUnmount` 必须调用 `dispose()`。
2. `ResizeObserver` 监听容器尺寸，`renderer.setSize(w, h, false)` 配合 CSS 100% 尺寸。
3. 渲染循环使用 `requestAnimationFrame`，`dispose` 中 `cancelAnimationFrame`。
4. 资源释放清单：对象几何体/材质、选中 `BoxHelper`、网格/坐标轴、`controls`、`renderer`（含 `forceContextLoss()`）。
5. 对象同步用**按 ID 增量对齐**（`syncObjects`），禁止每次变更清空重建场景。
6. 旋转在数据层是**角度**，渲染层乘 `DEGREES_TO_RADIANS`；平面几何体基础旋转单独存在于网格上，不写入业务数据。
7. 几何体类型、参数默认值和 UI 边界定义在 `packages/shared`；DTO 必须校验参数范围和形状兼容性。
   新增形状时同步类型、共享目录、工厂、API 校验与测试。限制细分等级，避免单个模型消耗过多资源。
8. 网格参数变化时替换并释放旧 `BufferGeometry`；不得在每帧或每次场景同步时无条件重建所有网格。
9. `TransformControls` 通过工具模式驱动，不在 Vue 组件中直接操作 Three.js 对象；卸载时释放控制器与 Gizmo helper。
10. WebGL 不可用时必须走降级 UI（`useWebglSupport`），不得抛白屏。
11. 指针拾取需区分“点击”和“拖拽旋转”（`CLICK_DRAG_THRESHOLD_PX`）。

## 8. 持久化与日志规范

- 场景项目位于 `DATA_DIR/projects/<UUID>.json`，用户资料位于 `DATA_DIR/users.json`，服务端会话位于 `DATA_DIR/sessions.json`；均为 UTF-8 可读 JSON。
- 密码字段只保存 bcrypt 哈希；会话文件含服务端认证状态，禁止提交、分享或写入日志。
- 旧 SQLite 数据由启动前的一次性迁移器导入；迁移幂等，只有所有 JSON 文件写入成功后才归档旧数据库。迁移失败时保留原数据库。
- 所有 JSON 文件必须校验；损坏时显式报错，禁止静默降级为空对象或空场景。
- 日志输出：开发环境 `pino-pretty` 可读 + 文件 `LOG_DIR/api.log`；生产环境单行 JSON。
- 请求日志由 `middleware/request-logger.ts` 自写中间件产出（不依赖 pino-http），必须带 `requestId`；4xx 记 `warn`，5xx 记 `error`。
- **禁止记录**：请求体、密码、密码哈希、CSRF token、会话 ID、Cookie、Authorization（已配置 `redact`）。
- `data/`、`logs/`、`*.db`、`.env` 必须在 `.gitignore` 中，禁止提交用户作品。

## 9. 错误处理

- 后端：业务错误抛 `ApiError`；zod 失败由中间件转 400；未知异常转 500 并记录堆栈。
- 前端：Axios 拦截器把任何失败归一化为 `ApiRequestError`，UI 只用 `describeError()` 取文案；项目 API 的 401 必须清理当前内存认证状态并提示重新登录。
- 每个异步入口必须覆盖：加载态、成功反馈、失败提示（`ElMessage`），不得静默失败。
- 危险操作（删除项目、丢弃未保存修改）必须二次确认。

## 10. 无障碍与样式

- 可交互元素使用语义标签或补 `role` / `tabindex` / `aria-label` / `aria-pressed`。
- 状态不能只用颜色表达：隐藏对象同时加删除线与图标；选中项同时有背景与边框。
- 键盘：列表项可 Tab 聚焦，Enter 选中，Delete 删除；Esc 取消重命名。
- 样式：全局只允许 `styles/main.css`（重置 + 变量 + 布局），组件样式一律 `scoped`。
- 颜色优先使用 `styles/main.css` 中的语义变量（`--primary-color`、`--success-color`、
  `--warning-color`、`--error-color`、`--text-color*`、`--bg-color*`、`--border-color`）；
  组件布局可使用对应的 `--app-*` 派生变量；禁止在组件里写 `!important`。

## 11. 测试要求

- 纯逻辑（`utils/*`）、store、错误归一化必须有单元测试（vitest，node 环境）。
- API 每个端点的成功与失败路径都要覆盖：校验失败、404、分页越界、非法 JSON、匿名访问、CSRF、认证限流和跨用户项目隔离。
- 认证测试必须验证 JSON 中只存密码哈希、服务端登出、会话 Cookie 属性和旧 SQLite 数据迁移保留。
- 测试使用独立临时数据目录，结束后删除；禁止依赖开发者本机数据。
- 提交前 `lint-staged` 只检查暂存文件；完整校验用 `pnpm lint && pnpm typecheck && pnpm test && pnpm build`。

## 12. 命令

```bash
pnpm install          # 安装依赖（Node >= 22.12）
pnpm dev              # 同时启动 API(4000) 与 Web(5173)
pnpm build            # 共享包 + 前后端构建
pnpm lint             # ESLint（全仓）
pnpm typecheck        # tsc / vue-tsc
pnpm test             # vitest（前后端）
pnpm format           # Prettier 写入
pnpm format:check     # Prettier 校验
```

## 13. 禁止事项

- 禁止引入需要本地 C++ 编译的原生依赖（含 `better-sqlite3`），会破坏安装可复现性。
- 禁止在组件内硬编码 API 地址、颜色、尺寸、分页大小。
- 禁止绕过 `SceneManager` 直接在组件操作 Three.js 对象。
- 禁止在 Gizmo 拖动过程中每帧把临时 Three.js 状态写入 store；只在拖动结束时提交一次完整变换。
- 禁止在前端路由/组件中代替后端授权；禁止将 Session/认证 JWT/CSRF token 写入 Web Storage。
- 禁止生产环境使用 Express MemoryStore 或把密码哈希、会话字段作为响应 DTO 返回。
- 禁止只做外观、没有实际行为的按钮/表单。
- 禁止提交 `.env`、数据库、日志、`node_modules`、`dist`。
- 禁止删除或改写既有迁移、`packages/shared` 的契约字段而不做前后端同步。
