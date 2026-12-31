# Monitor Dashboard

独立的监控大屏，**只读取真实 monitor-api 数据**，不内置演示数据。

技术栈：React 18 + Vite + Ant Design 5 + ECharts 5 + TypeScript。

## 启动

```bash
# 1. 启动认证服务（localhost:4020）与监控服务（127.0.0.1:4010）
pnpm --filter @3d-studio/auth dev
pnpm --filter @3d-studio/monitor-api dev

# 2. 配置大屏环境变量
cp apps/frontend/monitor-dashboard/.env.example apps/frontend/monitor-dashboard/.env

# 3. 启动大屏（127.0.0.1:5174）
pnpm --filter @3d-studio/monitor-dashboard dev
```

大屏使用与建模工作区相同的账号登录：Refresh Cookie 由认证服务写入，同一 host 下
两个前端自动共享，因此无需重复登录，也不需要手动填写查询令牌。查询请求使用
内存中的 Access Token，401 时会先用 Refresh Cookie 静默换新并重放一次。

monitor-api 的 CORS 允许列表默认包含 `http://localhost:5174`，如改端口需要同步
`MONITOR_CORS_ORIGINS`。monitor-api 需要配置 `MONITOR_JWT_JWKS_URL` 指向认证服务的
JWKS 端点，才能校验大屏的 Access Token。

## 数据口径

- 查询接口：`GET /api/v1/events?from&to&category&app&limit`，Bearer Access Token 鉴权。
- 大屏按 `EVENT_CATEGORIES` 并发查询 7 个分类（每类最多 500 条，API 上限），再在前端聚合。
- 指标：页面浏览量、页面数、刷新次数（`page.refreshCount > 0`）、错误总数、接口失败率、平均停留时长。
- 页面会话表：`page.name`、`enteredAt`、`leftAt`、`refreshAt`、`refreshCount`、平均停留、访问次数。
- 错误明细：`js-error` / `resource-error`，按事件时间倒序。

## 目录结构

```text
src/
├── App.tsx              # 登录门禁与页面编排
├── constants.ts         # 常量：分类、区间、限制、颜色、认证与环境默认值
├── types/               # 类型：事件契约、聚合结果、登录态、查询状态
├── api/                 # monitor-api 客户端 + 认证客户端 + 内存令牌
├── hooks/               # 数据流、登录态与 ECharts 封装
├── utils/               # 聚合与格式化（纯函数，可测试）
├── components/          # 面板、指标卡、图表、表格、登录面板与配置弹窗
└── styles/global.css    # 大屏布局与暗色主题
```

## 脚本

```bash
pnpm --filter @3d-studio/monitor-dashboard dev
pnpm --filter @3d-studio/monitor-dashboard build
pnpm --filter @3d-studio/monitor-dashboard typecheck
pnpm --filter @3d-studio/monitor-dashboard lint
pnpm --filter @3d-studio/monitor-dashboard test
```
