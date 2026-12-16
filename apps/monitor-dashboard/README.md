# Monitor Dashboard

独立的监控大屏，**只读取真实 monitor-api 数据**，不内置演示数据。

技术栈：React 18 + Vite + Ant Design 5 + ECharts 5 + TypeScript。

## 启动

```bash
# 1. 启动监控服务（127.0.0.1:4010）
pnpm --filter @3d-studio/monitor-api dev

# 2. 配置大屏环境变量
cp apps/monitor-dashboard/.env.example apps/monitor-dashboard/.env
# 把 VITE_MONITOR_QUERY_TOKEN 换成 apps/monitor-api/.env 里的 MONITOR_QUERY_TOKEN

# 3. 启动大屏（127.0.0.1:5174）
pnpm --filter @3d-studio/monitor-dashboard dev
```

未配置令牌时页面只显示配置引导，不会渲染任何伪造数据；令牌也可以临时在页面中填写，
仅保存在内存里，不写入 Web Storage 与日志。

monitor-api 的 CORS 允许列表默认包含 `http://localhost:5174`，如改端口需要同步
`MONITOR_CORS_ORIGINS`。

## 数据口径

- 查询接口：`GET /api/v1/events?from&to&category&app&limit`，Bearer 令牌鉴权。
- 大屏按 `EVENT_CATEGORIES` 并发查询 7 个分类（每类最多 500 条，API 上限），再在前端聚合。
- 指标：页面浏览量、页面数、刷新次数（`page.refreshCount > 0`）、错误总数、接口失败率、平均停留时长。
- 页面会话表：`page.name`、`enteredAt`、`leftAt`、`refreshAt`、`refreshCount`、平均停留、访问次数。
- 错误明细：`js-error` / `resource-error`，按事件时间倒序。

## 目录结构

```
src/
├── App.tsx              # 页面编排与主题
├── constants.ts         # 常量：分类、区间、限制、颜色、环境默认值
├── types/               # 类型：事件契约、聚合结果、查询状态
├── api/                 # monitor-api 客户端
├── hooks/               # 数据流与 ECharts 封装
├── utils/               # 聚合与格式化（纯函数，可测试）
├── components/          # 面板、指标卡、图表、表格、配置引导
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
