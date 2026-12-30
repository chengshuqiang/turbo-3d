import { theme } from 'antd'
import type { ThemeConfig } from 'antd'
import type { ChartPalette, MonitorCategory, ThemeMode } from '@/types'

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

/** 日期范围快捷选项：标签 + 向前天数（含今天）；上限 30 天，与 monitor-api 的 31 天窗口一致。 */
export const DATE_RANGE_PRESETS = [
  { label: '今天', days: 1 },
  { label: '近 7 天', days: 7 },
  { label: '近 30 天', days: 30 },
] as const

/** 默认选中最近一个月。 */
export const DEFAULT_DATE_RANGE_DAYS = 30
export const QUERY_PAGE_LIMIT = 500

/** 自动刷新间隔选项：0 表示关闭。 */
export const REFRESH_INTERVAL_PRESETS = [
  { label: '关闭', value: 0 },
  { label: '10 秒', value: 10_000 },
  { label: '20 秒', value: 20_000 },
  { label: '30 秒', value: 30_000 },
  { label: '60 秒', value: 60_000 },
] as const

export const DEFAULT_REFRESH_INTERVAL_MS = 60_000
export const MAX_TREND_BUCKETS = 48
export const MAX_PAGE_ROWS = 12
export const MAX_ERROR_ROWS = 20
export const MAX_RANKING_ROWS = 10
export const MAX_ERROR_TYPES = 8

/** 图表主色板：深浅两种主题共用。 */
export const CHART_COLORS = [
  '#12b981',
  '#38bdf8',
  '#a78bfa',
  '#f59e0b',
  '#f97316',
  '#f43f5e',
  '#64748b',
] as const

export const CHART_HEIGHT = 280

/** 图表视觉 token：ECharts 读不到 CSS 变量，按主题各存一份。 */
export const CHART_PALETTES: Record<ThemeMode, ChartPalette> = {
  light: {
    axisText: '#64748b',
    axisLine: 'rgba(100, 116, 139, 0.35)',
    splitLine: 'rgba(100, 116, 139, 0.14)',
    pieBorder: '#ffffff',
    pieLabel: '#334155',
    pieLabelLine: 'rgba(100, 116, 139, 0.4)',
  },
  dark: {
    axisText: '#a8b0ba',
    axisLine: 'rgba(255, 255, 255, 0.22)',
    splitLine: 'rgba(255, 255, 255, 0.1)',
    pieBorder: '#262a31',
    pieLabel: '#d8dde3',
    pieLabelLine: 'rgba(255, 255, 255, 0.3)',
  },
}

/** 接口失败率的告警阈值。 */
export const API_FAILURE_RATE_WARNING = 0.05

/** 查询令牌最小长度，与 monitor-api 的配置校验保持一致。 */
export const QUERY_TOKEN_MIN_LENGTH = 32

/** 主题模式持久化键。 */
export const MONITOR_THEME_STORAGE_KEY = 'monitor-dashboard:theme'

/** 大屏字体栈，深浅主题共用。 */
const DASHBOARD_FONT_FAMILY =
  "'Inter', 'PingFang SC', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif"

/** 表格融入面板背景：用 antd theme token 定制，不覆盖组件库内部类名。 */
const DASHBOARD_TABLE_THEME: ThemeConfig['components'] = {
  Table: {
    colorBgContainer: 'transparent',
    headerBg: 'transparent',
  },
}

/** 大屏 antd 主题：浅色为默认，深色沿用暗色底 + 品牌绿。 */
export const DASHBOARD_THEMES: Record<ThemeMode, ThemeConfig> = {
  light: {
    algorithm: theme.defaultAlgorithm,
    token: {
      colorPrimary: '#12b981',
      borderRadius: 10,
      fontFamily: DASHBOARD_FONT_FAMILY,
    },
    components: DASHBOARD_TABLE_THEME,
  },
  dark: {
    algorithm: theme.darkAlgorithm,
    token: {
      colorPrimary: '#12b981',
      colorBgBase: '#1c1f24',
      colorTextBase: '#e6e8eb',
      borderRadius: 10,
      fontFamily: DASHBOARD_FONT_FAMILY,
    },
    components: DASHBOARD_TABLE_THEME,
  },
}

export const DASHBOARD_TITLE = '前端监控大屏'
export const DASHBOARD_SUBTITLE = '页面生命周期 · 刷新 · 错误分类 · 接口质量'

export const DEFAULT_BASE_URL =
  import.meta.env.VITE_MONITOR_API_BASE_URL?.trim() || 'http://127.0.0.1:4010'
export const DEFAULT_APP = import.meta.env.VITE_MONITOR_APP?.trim() ?? ''
export const DEFAULT_QUERY_TOKEN = import.meta.env.VITE_MONITOR_QUERY_TOKEN?.trim() ?? ''
