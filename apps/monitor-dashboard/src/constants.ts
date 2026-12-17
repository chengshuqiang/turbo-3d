import { theme } from 'antd'
import type { ThemeConfig } from 'antd'
import type { MonitorCategory } from '@/types'

/** 查询覆盖的事件分类，与大屏聚合口径一致。 */
export const EVENT_CATEGORIES = [
  'page',
  'route',
  'performance',
  'js-error',
  'resource-error',
  'api',
  'custom',
] as const satisfies readonly MonitorCategory[]

export const CATEGORY_LABELS: Record<MonitorCategory, string> = {
  page: '页面浏览',
  route: '路由切换',
  performance: '性能指标',
  'js-error': 'JS 异常',
  'resource-error': '资源异常',
  api: '接口请求',
  custom: '自定义事件',
}

export const RANGE_PRESETS = [
  { label: '近 1 天', value: 1 },
  { label: '近 7 天', value: 7 },
  { label: '近 30 天', value: 30 },
] as const

export const DEFAULT_RANGE_DAYS = 1
export const QUERY_PAGE_LIMIT = 500
export const AUTO_REFRESH_MS = 60_000
export const MAX_TREND_BUCKETS = 48
export const MAX_PAGE_ROWS = 12
export const MAX_ERROR_ROWS = 20
export const MAX_RANKING_ROWS = 10
export const MAX_ERROR_TYPES = 8

/** 图表配色：ECharts 无法读取 CSS 变量，取值与 src/styles/global.css 的 --monitor-* 保持一致。 */
export const CHART_COLORS = [
  '#12b981',
  '#38bdf8',
  '#a78bfa',
  '#f59e0b',
  '#f97316',
  '#f43f5e',
  '#64748b',
] as const

/** 图表统一主题色：坐标轴文字、轴线、分割线与饼图描边。 */
export const CHART_HEIGHT = 280
export const CHART_AXIS_TEXT_COLOR = '#94a3b8'
export const CHART_AXIS_LINE_COLOR = 'rgba(148, 163, 184, 0.3)'
export const CHART_SPLIT_LINE_COLOR = 'rgba(148, 163, 184, 0.16)'
export const CHART_PIE_BORDER_COLOR = '#0b1224'
export const CHART_PIE_LABEL_COLOR = '#cbd5f5'
export const CHART_PIE_LABEL_LINE_COLOR = 'rgba(148, 163, 184, 0.4)'

/** 接口失败率的告警阈值。 */
export const API_FAILURE_RATE_WARNING = 0.05

/** 查询令牌最小长度，与 monitor-api 的配置校验保持一致。 */
export const QUERY_TOKEN_MIN_LENGTH = 32

/** 大屏 antd 主题：暗色底 + 品牌绿。 */
export const DASHBOARD_THEME: ThemeConfig = {
  algorithm: theme.darkAlgorithm,
  token: {
    colorPrimary: '#12b981',
    colorBgBase: '#070b16',
    colorTextBase: '#e2e8f0',
    borderRadius: 10,
    fontFamily:
      "'Inter', 'PingFang SC', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif",
  },
}

export const DASHBOARD_TITLE = '前端监控大屏'
export const DASHBOARD_SUBTITLE = '页面生命周期 · 刷新 · 错误分类 · 接口质量'

export const DEFAULT_BASE_URL =
  import.meta.env.VITE_MONITOR_API_BASE_URL?.trim() || 'http://127.0.0.1:4010'
export const DEFAULT_APP = import.meta.env.VITE_MONITOR_APP?.trim() ?? ''
export const DEFAULT_QUERY_TOKEN = import.meta.env.VITE_MONITOR_QUERY_TOKEN?.trim() ?? ''
