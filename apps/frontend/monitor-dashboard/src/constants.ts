import { theme } from 'antd'
import { API_PREFIX } from '@3d-studio/shared'
import type { ThemeConfig } from 'antd'
import type {
  ChartPalette,
  DashboardView,
  MonitorCategory,
  MonitorSource,
  ThemeMode,
} from '@/types'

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

/** 头部菜单：概览与前后端错误分页。 */
export const DASHBOARD_VIEW_ITEMS: readonly { key: DashboardView; label: string }[] = [
  { key: 'overview', label: '概览' },
  { key: 'frontend-errors', label: '前端错误' },
  { key: 'backend-errors', label: '后端错误' },
]

/** 错误分页标题与说明。 */
export const ERROR_PAGE_META: Record<
  'frontend-errors' | 'backend-errors',
  { title: string; subtitle: string }
> = {
  'frontend-errors': {
    title: '前端错误',
    subtitle: '浏览器 SDK 上报的 JS 异常与资源异常，点击行查看堆栈详情',
  },
  'backend-errors': {
    title: '后端错误',
    subtitle: 'Node SDK 上报的服务端异常，点击行查看堆栈详情',
  },
}

/** 事件来源中文名。 */
export const SOURCE_LABELS: Record<MonitorSource, string> = {
  frontend: '前端',
  backend: '后端',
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
/** 多维分布图展示的分组数量。 */
export const MAX_DISTRIBUTION_ROWS = 10
/** 详情抽屉里堆栈的展示高度（px）。 */
export const STACK_PREVIEW_HEIGHT = 320

/** 图表主色板：深浅两种主题共用。 */
/**
 * 图表主色阶：围绕品牌绿做明度分层，同源数据不再使用彩虹色。
 * 深色主题下整体提亮一档，保证在 #262a31 面板上的对比度。
 */
export const CHART_SERIES_LIGHT = ['#12b981', '#0e9f6e', '#4ecfa4', '#8adcc0', '#94a3b8'] as const
export const CHART_SERIES_DARK = ['#2fd8a4', '#12b981', '#6fe3bd', '#a2ecd5', '#94a3b8'] as const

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
    series: CHART_SERIES_LIGHT,
    danger: '#f43f5e',
  },
  dark: {
    axisText: '#a8b0ba',
    axisLine: 'rgba(255, 255, 255, 0.22)',
    splitLine: 'rgba(255, 255, 255, 0.1)',
    pieBorder: '#262a31',
    pieLabel: '#d8dde3',
    pieLabelLine: 'rgba(255, 255, 255, 0.3)',
    series: CHART_SERIES_DARK,
    danger: '#fb7185',
  },
}

/** 接口失败率的告警阈值。 */
export const API_FAILURE_RATE_WARNING = 0.05

/** 认证服务地址：独立部署，默认 4020；与大屏同 host 时共享 Refresh Cookie。 */
export const DEFAULT_AUTH_BASE_URL =
  import.meta.env.VITE_AUTH_BASE_URL?.trim() || 'http://localhost:4020'

/** 认证服务端点，路径前缀与业务 API 共用 API_PREFIX。 */
export const AUTH_LOGIN_PATH = `${API_PREFIX}/auth/login`
export const AUTH_REFRESH_PATH = `${API_PREFIX}/auth/refresh`
export const AUTH_LOGOUT_PATH = `${API_PREFIX}/auth/logout`

/** Access Token 静默刷新：到期前 2 分钟触发，最短延迟避免频繁请求。 */
export const TOKEN_REFRESH_AHEAD_MS = 120_000
export const MIN_TOKEN_REFRESH_DELAY_MS = 10_000
/** 未登录时被唤醒的会话探测节流：避免每次切标签页都请求认证服务。 */
export const SESSION_PROBE_MIN_INTERVAL_MS = 15_000

/** 登录页与账号区文案。 */
export const LOGIN_TITLE = '登录监控大屏'
export const LOGIN_SUBTITLE = '使用 3D Studio 账号登录，登录状态与建模工作区共享'
export const LOGIN_EMAIL_LABEL = '邮箱'
export const LOGIN_PASSWORD_LABEL = '密码'
export const LOGIN_EMAIL_PLACEHOLDER = '请输入邮箱'
export const LOGIN_PASSWORD_PLACEHOLDER = '请输入密码'
export const LOGIN_EMAIL_REQUIRED = '请填写邮箱'
export const LOGIN_EMAIL_INVALID = '邮箱格式不正确'
export const LOGIN_PASSWORD_REQUIRED = '请填写密码'
export const MESSAGE_AUTH_UNREACHABLE = '无法连接认证服务，请确认 auth 服务已启动'
export const LOGIN_SUBMIT_LABEL = '登录'
export const LOGIN_REGISTER_HINT = '还没有账号？请先在建模工作区完成注册'
export const LOGOUT_LABEL = '退出登录'
/** 账号下拉菜单项 key：退出登录。 */
export const ACCOUNT_MENU_LOGOUT_KEY = 'logout'
export const SETTINGS_MODAL_TITLE = '监控服务配置'
export const MESSAGE_SESSION_EXPIRED = '登录已过期，请重新登录'

/** 主题模式持久化键。 */
export const MONITOR_THEME_STORAGE_KEY = 'monitor-dashboard:theme'

/** 明暗切换按钮文案：与 web 端保持一致，按钮只显示图标，文案走 aria-label / title。 */
export const THEME_LABEL_TO_DARK = '切换到深色模式'
export const THEME_LABEL_TO_LIGHT = '切换到浅色模式'

/** 大屏字体栈，深浅主题共用。 */
const DASHBOARD_FONT_FAMILY =
  "'Inter', 'PingFang SC', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif"

/**
 * 表格与菜单的组件级 token。
 *
 * 关键点：antd 会以 Table 的 colorBgContainer 为基准派生行 hover 色，
 * 这里显式给出底色、headerBg、rowHoverBg 与 borderColor，
 * 全部走组件 token 定制，不覆盖 `.ant-*` 内部类名。
 * 色值需与 styles/global.css 的同名语义 token 保持一致。
 */
const TABLE_THEME_LIGHT: ThemeConfig['components'] = {
  Table: {
    // 用与面板一致的具体底色，不用 transparent：
    // transparent 会让 sticky 列背景透出下层内容，行 hover 也缺少稳定的底色基准
    colorBgContainer: '#ffffff',
    headerBg: '#f8fafc',
    headerColor: '#64748b',
    headerSplitColor: 'transparent',
    headerBorderRadius: 5,
    borderColor: '#e2e8f0',
    rowHoverBg: '#f1f5f9',
    rowSelectedBg: '#e9f8f2',
    rowSelectedHoverBg: '#dff4ec',
    cellPaddingBlockSM: 8,
  },
  Menu: {
    itemBg: 'transparent',
    itemHoverBg: '#f1f5f9',
    itemSelectedBg: 'transparent',
    itemHoverColor: '#12b981',
    itemSelectedColor: '#12b981',
    horizontalItemSelectedColor: '#12b981',
    activeBarBorderWidth: 0,
    itemBorderRadius: 5,
  },
}

const TABLE_THEME_DARK: ThemeConfig['components'] = {
  Table: {
    // 与暗色面板同色，保证 sticky 列、空态与行 hover 都有确定的底色基准
    colorBgContainer: '#262a31',
    headerBg: '#2c313a',
    headerColor: '#a8b0ba',
    headerSplitColor: 'transparent',
    headerBorderRadius: 5,
    borderColor: '#3a4049',
    rowHoverBg: '#323842',
    rowSelectedBg: '#2f4a41',
    rowSelectedHoverBg: '#365449',
    cellPaddingBlockSM: 8,
  },
  Menu: {
    itemBg: 'transparent',
    itemHoverBg: '#323842',
    itemSelectedBg: 'transparent',
    itemHoverColor: '#12b981',
    itemSelectedColor: '#12b981',
    horizontalItemSelectedColor: '#12b981',
    activeBarBorderWidth: 0,
    itemBorderRadius: 5,
  },
}

/** 大屏 antd 主题：浅色为默认，深色沿用暗色底 + 品牌绿。 */
export const DASHBOARD_THEMES: Record<ThemeMode, ThemeConfig> = {
  light: {
    algorithm: theme.defaultAlgorithm,
    token: {
      colorPrimary: '#12b981',
      borderRadius: 5,
      fontFamily: DASHBOARD_FONT_FAMILY,
    },
    components: TABLE_THEME_LIGHT,
  },
  dark: {
    algorithm: theme.darkAlgorithm,
    token: {
      colorPrimary: '#12b981',
      colorBgBase: '#1c1f24',
      colorTextBase: '#e6e8eb',
      borderRadius: 5,
      fontFamily: DASHBOARD_FONT_FAMILY,
    },
    components: TABLE_THEME_DARK,
  },
}

export const DASHBOARD_TITLE = '前端监控大屏'
export const DASHBOARD_SUBTITLE = '页面生命周期 · 刷新 · 错误分类 · 接口质量'

/** 大屏自监控：与大屏查询的应用区分开，便于在事件列表里单独筛选。 */
export const MONITOR_APP_NAME = '3d-studio-monitor-dashboard'
export const MONITOR_APP_ID = '3d-studio-monitor-dashboard'
export const MONITOR_REPORT_INTERVAL_MS = 10_000
export const MONITOR_REPORT_BATCH_SIZE = 20

export const DEFAULT_BASE_URL =
  import.meta.env.VITE_MONITOR_API_BASE_URL?.trim() || 'http://127.0.0.1:4010'
export const DEFAULT_APP = import.meta.env.VITE_MONITOR_APP?.trim() ?? ''
