/**
 * 监控大屏类型。
 *
 * 领域模型直接复用 `packages/shared` 的监控契约；本文件只保留大屏自身的视图模型。
 */

import type { ReactNode } from 'react'
import type { Dayjs } from 'dayjs'
import type { EChartsCoreOption } from 'echarts/core'
import type {
  AuthCredentials,
  AuthUser,
  MonitorAggregateResult,
  MonitorCategory,
  MonitorEventQueryResult,
  MonitorSource,
} from '@3d-studio/shared'

export type {
  MonitorAggregateBucket,
  MonitorAggregateCount,
  MonitorAggregatePoint,
  MonitorAggregateQuery,
  MonitorAggregateResult,
  MonitorCategory,
  MonitorCustom,
  MonitorDevice,
  MonitorError,
  MonitorEvent,
  MonitorMetric,
  MonitorPage,
  MonitorSource,
} from '@3d-studio/shared'

/** 事件查询响应：与 monitor-api 契约同名转出。 */
export type EventQueryResult = MonitorEventQueryResult

/** 日期范围选择器的值。 */
export type DateRange = [Dayjs, Dayjs]

/** 大屏视图：概览与前后端错误分页。 */
export type DashboardView = 'overview' | 'frontend-errors' | 'backend-errors'

/** 大屏查询配置：鉴权由内存中的 Access Token 承担，配置里不再保存令牌。 */
export interface MonitorClientConfig {
  baseUrl: string
  app?: string
}

/** 登录态：启动恢复会话期间为 initializing。 */
export type AuthStatus = 'initializing' | 'authenticated' | 'anonymous' | 'error'

/** 认证钩子的返回值。 */
export interface MonitorAuthApi {
  user: AuthUser | null
  status: AuthStatus
  isAuthenticated: boolean
  isSubmitting: boolean
  errorMessage: string
  signIn: (credentials: AuthCredentials) => Promise<void>
  signOut: () => Promise<void>
}

/** 登录面板组件 props。 */
export interface LoginPanelProps {
  onSubmit: (credentials: AuthCredentials) => Promise<void>
  isSubmitting: boolean
  errorMessage: string
}

export interface MonitorQueryRange {
  from: string
  to: string
}

export type DataStatus = 'idle' | 'loading' | 'success' | 'error'

export interface MonitorSummary {
  pageViews: number
  uniquePages: number
  refreshes: number
  jsErrors: number
  resourceErrors: number
  errorCount: number
  apiRequests: number
  apiFailures: number
  avgPageDurationMs: number
}

export interface PageSessionRow {
  key: string
  name: string
  path: string
  enteredAt?: string
  leftAt?: string
  refreshAt?: string
  refreshCount: number
  visits: number
  avgDurationMs: number
  lastSeen: string
}

export interface CategoryCount {
  category: MonitorCategory
  label: string
  count: number
}

export interface NameCount {
  name: string
  count: number
}

export interface TrendPoint {
  label: string
  events: number
  errors: number
}

/** 错误明细行：包含堆栈，供详情抽屉高亮展示。 */
export interface ErrorRow {
  key: string
  category: string
  source: MonitorSource
  name: string
  message: string
  stack?: string
  page: string
  url?: string
  traceId?: string
  app: string
  appId: string
  timestamp: string
}

export interface MonitorSnapshot {
  totalEvents: number
  summary: MonitorSummary
  pageSessions: PageSessionRow[]
  trend: TrendPoint[]
  categoryCounts: CategoryCount[]
  errorTypeCounts: NameCount[]
  durationRanking: PageSessionRow[]
  errorRows: ErrorRow[]
  /** 按来源拆分的错误明细，供前后端错误分页使用。 */
  errorRowsBySource: Record<MonitorSource, ErrorRow[]>
}

/** monitor-api 的统一响应外壳，仅取读取提示所需字段。 */
export interface ErrorPayload {
  data?: { requestId?: string }
  msg?: string
  code?: number
}

/** 数据流钩子的返回值。 */
export interface MonitorDataResult {
  status: DataStatus
  error?: string
  snapshot?: MonitorSnapshot
}

/** 聚合数据流钩子的返回值。 */
export interface AggregateDataResult {
  status: DataStatus
  error?: string
  aggregate?: MonitorAggregateResult
}

/** 大屏配置表单值（antd Form 字段）。 */
export interface ConfigGateFormValues {
  baseUrl: string
  app?: string
}

/** 配置表单组件 props。 */
export interface ConfigGateProps {
  initial: MonitorClientConfig
  onSubmit: (config: MonitorClientConfig) => void
  onCancel?: () => void
  compact?: boolean
}

/** 配置表单钩子的返回值。 */
export interface ConfigGateApi {
  initialValues: ConfigGateFormValues
  submit: (values: ConfigGateFormValues) => void
}

/** 顶部栏组件 props。 */
export interface AppHeaderProps {
  view: DashboardView
  onViewChange: (view: DashboardView) => void
  dateRange: DateRange
  onDateRangeChange: (range: DateRange) => void
  app: string
  onAppChange: (app: string) => void
  autoRefreshInterval: number
  onAutoRefreshIntervalChange: (value: number) => void
  compareEnabled: boolean
  onCompareEnabledChange: (enabled: boolean) => void
  onRefresh: () => void
  onOpenSettings: () => void
  loading: boolean
  range: MonitorQueryRange
  /** 当前登录用户邮箱，展示在账号区。 */
  email: string
  onSignOut: () => void
  signOutLoading: boolean
}

/** 大屏主视图组件 props：登录态由外层 App 提供。 */
export interface DashboardScreenProps {
  email: string
  onSignOut: () => void
  signOutLoading: boolean
}

/** 顶部栏钩子的返回值：应用名草稿。 */
export interface AppHeaderState {
  draftApp: string
  setDraftApp: (value: string) => void
  commitApp: () => void
}

/** 指标卡数据。 */
export interface MetricItem {
  label: string
  value: string
  hint: string
  tone?: 'brand' | 'warning' | 'danger'
}

/** 指标卡组件 props。 */
export interface MetricOverviewProps {
  summary: MonitorSummary
}

/** 图表面板组件 props。 */
export interface ChartPanelProps {
  title: string
  subtitle?: string
  extra?: ReactNode
  loading?: boolean
  children: ReactNode
}

/** ECharts 容器组件 props。 */
export interface ChartCanvasProps {
  option: EChartsCoreOption
  height?: number
}

/** 图表空态组件 props。 */
export interface ChartEmptyProps {
  description: string
}

/** 趋势图组件 props。 */
export interface TrendChartProps {
  points: TrendPoint[]
}

/** 分类分布图组件 props。 */
export interface CategoryChartProps {
  counts: CategoryCount[]
}

/** 错误类型分布图组件 props。 */
export interface ErrorTypeChartProps {
  counts: NameCount[]
}

/** 多维分布图组件 props。 */
export interface DistributionChartProps {
  counts: NameCount[]
}

/** 停留时长排行图组件 props。 */
export interface DurationChartProps {
  rows: PageSessionRow[]
}

/** 错误明细表组件 props。 */
export interface ErrorEventTableProps {
  rows: ErrorRow[]
  onSelect: (row: ErrorRow) => void
}

/** 错误详情抽屉组件 props。 */
export interface ErrorDetailDrawerProps {
  row?: ErrorRow
  open: boolean
  onClose: () => void
}

/** 堆栈高亮片段。 */
export interface HighlightToken {
  text: string
  tone: 'plain' | 'location' | 'keyword'
}

/** 错误分页组件 props。 */
export interface ErrorPageProps {
  source: MonitorSource
  rows: ErrorRow[]
  loading: boolean
  onSelect: (row: ErrorRow) => void
}

/** 页面会话表组件 props。 */
export interface PageSessionTableProps {
  rows: PageSessionRow[]
}

/** 大屏根组件的状态与动作（由 `use-dashboard` 提供）。 */
export interface DashboardApi {
  baseConfig: MonitorClientConfig
  config: MonitorClientConfig
  view: DashboardView
  setView: (view: DashboardView) => void
  dateRange: DateRange
  setDateRange: (range: DateRange) => void
  appFilter: string
  setAppFilter: (app: string) => void
  autoRefreshInterval: number
  setAutoRefreshInterval: (value: number) => void
  settingsOpen: boolean
  openSettings: () => void
  closeSettings: () => void
  applyConfig: (config: MonitorClientConfig) => void
  status: DataStatus
  error?: string
  snapshot?: MonitorSnapshot
  aggregateStatus: DataStatus
  aggregate?: MonitorAggregateResult
  compareEnabled: boolean
  setCompareEnabled: (enabled: boolean) => void
  previousRange: MonitorQueryRange
  comparison: ComparisonRow[]
  selectedError?: ErrorRow
  selectError: (row: ErrorRow) => void
  closeError: () => void
  range: MonitorQueryRange
  reload: () => void
}

/** 大屏自监控错误边界。 */
export interface MonitorErrorBoundaryProps {
  children: ReactNode
}

export interface MonitorErrorBoundaryState {
  failed: boolean
}

/** 环比对比：本期、上期与变化幅度。 */
export interface ComparisonRow {
  key: string
  label: string
  current: number
  previous: number
  deltaText: string
  trend: 'up' | 'down' | 'flat'
}

/** 对比面板组件 props。 */
export interface ComparePanelProps {
  rows: ComparisonRow[]
  loading: boolean
  previousRange?: MonitorQueryRange
}

/** 界面主题模式。 */
export type ThemeMode = 'light' | 'dark'

/** 明暗主题切换状态与动作。 */
export interface ThemeModeApi {
  mode: ThemeMode
  toggleMode: () => void
}

/** 图表视觉 token：ECharts 读不到 CSS 变量，按主题各存一份。 */
export interface ChartPalette {
  axisText: string
  axisLine: string
  splitLine: string
  pieBorder: string
  pieLabel: string
  pieLabelLine: string
  /** 主题色阶：图表统一从这里取色，顺序为品牌主色 → 深 → 浅 → 中性。 */
  series: readonly string[]
  /** 告警语义色：仅用于错误量这类本身就表示状态的数据。 */
  danger: string
}
