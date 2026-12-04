# AGENTS.md

本仓库的工程规范集中在 [`skills/browser-3d-studio/SKILL.md`](./skills/browser-3d-studio/SKILL.md)。
任何 AI 编码助手（含 Copilot、Claude、Codex、WorkBuddy）在改动代码前必须先阅读该文件。
涉及 UI/UX 设计时，还应参考 [`skills/apple-design/SKILL.md`](./skills/apple-design/SKILL.md)。
Apple Design Skill 是基于 Apple 公开 HIG 的项目内设计参考，不是 Apple 官方 Skill，也不覆盖本仓库的工程约束或主题变量。

要点速览（完整约束以 Skill 为准）：

- Monorepo：pnpm workspace + Turborepo；仅使用 `pnpm`，不要混用 npm/yarn。
- API 契约唯一来源：`packages/shared`；前端与后端都从这里导入类型与边界常量。
- 常量进 `constant.ts`，类型进 `types/`，异步流程进 `composables/`，禁止硬编码与魔鬼数字。
- 3D 只通过 `apps/web/src/three/*` 与 `use-scene-viewport` 访问；组件内不出现 `new THREE.*`。
- 状态单向流动：`store → props → SceneManager`；3D 层上报对象选择与 Gizmo 拖动结束后的变换。
- 持久化用 Node 内置 `node:sqlite`，禁止引入需本地编译的原生数据库驱动。
- Express API 按 `modules/<module>` 分层；Routes/Controllers 不写 SQL，Services 不依赖 Express 请求对象，Repositories 集中持久化。
- 认证使用 SQLite 服务端会话、HttpOnly Cookie、CSRF 校验和 bcrypt 密码哈希；禁止将认证信息写入 Web Storage 或日志，项目必须按用户 ID 隔离。
- 日志用 pino，禁止记录请求体、令牌与 Cookie。
- 提交前必须通过 `pnpm lint`、`pnpm typecheck`、`pnpm test`、`pnpm build`。
- 不要自动执行 `git commit`，改动完成后交由人工确认。
