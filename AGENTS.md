# AGENTS.md

本仓库的工程规范集中在 [`skills/browser-3d-studio/SKILL.md`](./skills/browser-3d-studio/SKILL.md)。
任何 AI 编码助手（含 Copilot、Claude、Codex、WorkBuddy）在改动代码前必须先阅读该文件。
涉及 UI/UX 设计时，还应参考 [`skills/apple-design/SKILL.md`](./skills/apple-design/SKILL.md)。
Apple Design Skill 是基于 Apple 公开 HIG 的项目内设计参考，不是 Apple 官方 Skill，也不覆盖本仓库的工程约束或主题变量。

**每次提问都要先读整个 Skill**：收到任务后，第一步必须完整读取 `skills/browser-3d-studio/SKILL.md`
（读完整个文件，不允许只看摘要或凭记忆），再检索代码、给出方案或动手修改；
涉及 UI/UX 时同样完整读取 `skills/apple-design/SKILL.md`。

## Skill 菜单

完整索引（读取顺序、全部 skill 清单、副本同步与新增登记规则）见
[`skills/README.md`](./skills/README.md)。按本次改动所属项目加载：

| 范围                              | 必读                | 按需加载                                                                                   |
| --------------------------------- | ------------------- | ------------------------------------------------------------------------------------------ |
| 全仓任意改动                      | `browser-3d-studio` | —                                                                                          |
| 涉及 UI/UX                        | 加 `apple-design`   | —                                                                                          |
| `apps/frontend/web`               | 以上                | `element-plus-skills`（Element Plus 组件/主题/i18n）、`vueuse-functions`（`@vueuse/core`） |
| `apps/frontend/monitor-dashboard` | 以上                | `ant-design-vue`（只对照 API；本项目是 React，禁止照搬 Vue 代码）                          |
| `apps/backend/*`、`packages/*`    | `browser-3d-studio` | —                                                                                          |

技术栈 skill 与其四份工具目录副本（`.agents`、`.claude`、`.codebuddy`、`.trae`）的维护要求以菜单为准。

要点速览（完整约束以 Skill 为准）：

- 开始任何任务前先完整读取 Skill，再决定改哪些文件。
- 类型就近：`interface` / `type` / 枚举只放在所属模块自己的类型文件中（`types/`、`dto/`、`models/`），
  禁止写在组件、路由、工具函数里就地声明并导出的业务类型。
- 常量就近：常量放在所属模块自己的 `constant.ts` / `constants.ts`，禁止把常量散落在实现文件里，
  也禁止把某个模块的常量长期放在另一个模块中。
- 组件零业务逻辑：`.vue` / `.tsx` 只保留模板（JSX）结构、样式与最小编排，
  请求、状态派生、事件编排等 TS 逻辑收敛到 `composables/`（Vue）或 `hooks/`（React）。
- Monorepo：pnpm workspace + Turborepo；仅使用 `pnpm`，不要混用 npm/yarn。
- API 契约唯一来源：`packages/shared`；前端与后端都从这里导入类型与边界常量。
- 3D 只通过 `apps/frontend/web/src/three/*` 与 `use-scene-viewport` 访问；组件内不出现 `new THREE.*`。
- 状态单向流动：`store → props → SceneManager`；3D 层上报对象选择与 Gizmo 拖动结束后的变换。
- 持久化用 Node 内置 `node:sqlite`，禁止引入需本地编译的原生数据库驱动。
- Express API 按 `modules/<module>` 分层；Routes/Controllers 不写 SQL，Services 不依赖 Express 请求对象，Repositories 集中持久化。
- 认证统一走独立认证服务（`apps/backend/auth`）：Access JWT 只存前端内存，Refresh Token 仅走 HttpOnly Cookie，刷新/登出校验 Origin 与自定义请求头；密码用 bcrypt 哈希。禁止将认证信息写入 Web Storage 或日志，业务数据必须按 JWT `sub` 隔离。
- 日志用 pino，禁止记录请求体、令牌与 Cookie。
- 提交前必须通过 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`。
- 修改完成后不要直接提交代码：禁止自动执行 `git commit`、`git push`，先汇报改动，交由人工确认后再提交。
