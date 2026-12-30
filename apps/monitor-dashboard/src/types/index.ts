/** 监控大屏使用的领域类型，字段与 monitor-sdk / monitor-api 契约保持一致。 */

import type { ReactNode } from 'react'
import type { Dayjs } from 'dayjs'
import type { EChartsCoreOption } from 'echarts/core'

/** 日期范围选择器的值。 */
export type DateRange = [Dayjs, Dayjs]

export type MonitorCategory =
  'page' | 'route' | 'performance' | 'js-error' | 'resource-error' | 'api' | 'custom'

export interface MonitorPage {
  title?: string
  path?: string
  routeName?: string
  referrerOrigin?: string
  name?: string
  enteredAt?: string
  leftAt?: string
  refreshAt?: string
  refreshCount?: number
}

export interface MonitorError {
  name: string
  message: string
}

export interface MonitorMetric {
  name: string
  value: number
  unit: string
}

export interface MonitorCustom {
  name: string
  properties?: Record<string, string | number | boolean | null>
}

export interface MonitorEvent {
  id: string
  category: MonitorCategory
  app: string
  appId?: string
  environment: string
  timestamp: string
  page?: MonitorPage
  durationMs?: number
  statusCode?: number
  success?: boolean
  method?: string
  metric?: MonitorMetric
  error?: MonitorError
  custom?: MonitorCustom
}

export interface EventQueryResult {
  events: MonitorEvent[]
  hasMore: boolean
}

export interface MonitorClientConfig {
  baseUrl: string
  token: string
  app?: string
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

export interface ErrorRow {
  key: string
  category: string
  name: string
  message: string
  page: string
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
}

/** monitor-api 的错误响应体，仅取读取提示所需字段。 */
export interface ErrorPayload {
  error?: { code?: string; message?: string }
}

/** 数据流钩子的返回值。 */
export interface MonitorDataResult {
  status: DataStatus
  error?: string
  snapshot?: MonitorSnapshot
  reload: () => void
}

/** 大屏配置表单值（antd Form 字段）。 */
export interface ConfigGateFormValues {
  baseUrl: string
  token: string
  app?: string
}

/** 配置表单组件 props。 */
export interface ConfigGateProps {
  initial?: MonitorClientConfig | null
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
  dateRange: DateRange
  onDateRangeChange: (range: DateRange) => void
  app: string
  onAppChange: (app: string) => void
  autoRefreshInterval: number
  onAutoRefreshIntervalChange: (value: number) => void
  onRefresh: () => void
  onOpenSettings: () => void
  loading: boolean
  range: MonitorQueryRange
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

/** 停留时长排行图组件 props。 */
export interface DurationChartProps {
  rows: PageSessionRow[]
}

/** 错误明细表组件 props。 */
export interface ErrorEventTableProps {
  rows: ErrorRow[]
}

/** 页面会话表组件 props。 */
export interface PageSessionTableProps {
  rows: PageSessionRow[]
}

/** 大屏根组件的状态与动作（由 `use-dashboard` 提供）。 */
export interface DashboardApi {
  baseConfig: MonitorClientConfig | null
  config: MonitorClientConfig | null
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
  range: MonitorQueryRange
  reload: () => void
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
}
