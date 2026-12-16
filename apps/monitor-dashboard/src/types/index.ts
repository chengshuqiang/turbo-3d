/** 监控大屏使用的领域类型，字段与 monitor-sdk / monitor-api 契约保持一致。 */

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
