/**
 * 监控事件契约。
 *
 * `monitor-sdk`（采集）、`monitor-api`（存储与查询）与 `monitor-dashboard`（展示）
 * 共用本文件，任何新增字段都必须先改这里，避免三端各自维护互不一致的定义。
 */

/** 事件来源：浏览器 SDK 上报前端事件，Node SDK 上报后端事件。 */
export type MonitorSource = 'frontend' | 'backend'

/** 事件分类：页面、路由、性能、错误、接口与自定义。 */
export type MonitorCategory =
  'page' | 'route' | 'performance' | 'js-error' | 'resource-error' | 'api' | 'custom'

/**
 * 设备画像与浏览器指纹。
 *
 * 刻意不采集 Canvas / WebGL / 字体 / 音频等可跨站关联的强指纹特征，
 * 也不包含 IP、Cookie、账号与请求内容。
 */
export interface MonitorDevice {
  /** 指纹散列（16 位十六进制）：对归一化信号做 FNV-1a 单向散列。 */
  fingerprint: string
  /** 浏览器 UA，已裁剪长度并脱敏邮箱/长 ID。 */
  userAgent?: string
  /** navigator.platform。 */
  platform?: string
  /** navigator.language。 */
  language?: string
  /** IANA 时区，例如 Asia/Shanghai。 */
  timezone?: string
  /** 屏幕分辨率，例如 1920x1080。 */
  screen?: string
  /** 视口尺寸，例如 1280x720（不参与指纹散列，仅作参考）。 */
  viewport?: string
  /** 设备像素比。 */
  devicePixelRatio?: number
  /** 屏幕色深。 */
  colorDepth?: number
  /** 逻辑 CPU 核心数。 */
  hardwareConcurrency?: number
  /** 是否为触屏设备。 */
  touch: boolean
}

/**
 * 页面维度信息。
 * `name`、`enteredAt`、`leftAt`、`refreshAt`、`refreshCount` 只由 SDK 会话层写入。
 */
export interface MonitorPage {
  /** 文档标题。 */
  title?: string
  /** 完整页面地址（含 query 与 hash），已知敏感值已脱敏；仅用于定位问题。 */
  url?: string
  /** 去掉查询串与 hash 的路径，用于聚合分组。 */
  path?: string
  /** 路由名称。 */
  routeName?: string
  /** 来源站点（仅 origin）。 */
  referrerOrigin?: string
  /** 归一化页面名称：路由名 > 文档标题 > 路径。 */
  name?: string
  /** 进入页面时间（ISO 8601）。 */
  enteredAt?: string
  /** 离开页面时间（ISO 8601）。 */
  leftAt?: string
  /** 本次进入由刷新触发时的刷新时间（ISO 8601）。 */
  refreshAt?: string
  /** 同一页面连续刷新次数。 */
  refreshCount?: number
}

export interface MonitorError {
  name: string
  message: string
  /** 错误堆栈（首帧即错误分组依据），供大屏高亮展示。 */
  stack?: string
}

export interface MonitorMetric {
  name: string
  value: number
  unit: string
}

export type MonitorCustomValue = string | number | boolean | null

export interface MonitorCustom {
  name: string
  properties?: Record<string, MonitorCustomValue>
}

/** 上报与查询的统一事件模型。 */
export interface MonitorEvent {
  id: string
  category: MonitorCategory
  /** 事件来源，前后端错误分页按该字段区分。 */
  source: MonitorSource
  /** 应用名，来自 options.appName。 */
  app: string
  /** 应用标识，来自 options.appId。 */
  appId?: string
  environment: string
  timestamp: string
  /** 会话标识：同一标签页会话内稳定，用于跨事件关联。 */
  sessionId?: string
  /** 页面链路标识：每次进入页面重新生成。 */
  traceId?: string
  /** 发布版本号，供后续 source map 反解使用。 */
  release?: string
  /** 设备画像与浏览器指纹，由 SDK 统一采集，业务入参不能伪造。 */
  device?: MonitorDevice
  /** 错误唯一 ID（16 位十六进制散列），客户端去重、服务端聚合相同错误。 */
  errorId?: string
  page?: MonitorPage
  /** 页面停留时长或接口耗时，单位毫秒。 */
  durationMs?: number
  statusCode?: number
  success?: boolean
  method?: string
  metric?: MonitorMetric
  error?: MonitorError
  custom?: MonitorCustom
}

/** GET /api/v1/events 的查询参数契约。 */
export interface MonitorEventQuery {
  from: string
  to: string
  category?: MonitorCategory
  source?: MonitorSource
  app?: string
  limit: number
}

/** GET /api/v1/events 的响应契约。 */
export interface MonitorEventQueryResult {
  events: MonitorEvent[]
  hasMore: boolean
}

/** 聚合查询的时间分桶粒度。 */
export type MonitorAggregateBucket = 'hour' | 'day'

/** GET /api/v1/aggregate 的查询参数契约。 */
export interface MonitorAggregateQuery {
  from: string
  to: string
  source?: MonitorSource
  app?: string
  bucket: MonitorAggregateBucket
}

/** 单个聚合分组的名称与计数。 */
export interface MonitorAggregateCount {
  name: string
  count: number
}

/** 趋势分桶：桶起点（ISO 8601）、事件量、错误量与接口失败量。 */
export interface MonitorAggregatePoint {
  bucket: string
  events: number
  errors: number
  apiFailures: number
}

/** GET /api/v1/aggregate 的响应契约。 */
export interface MonitorAggregateResult {
  totalEvents: number
  bucket: MonitorAggregateBucket
  trend: MonitorAggregatePoint[]
  byCategory: MonitorAggregateCount[]
  byErrorName: MonitorAggregateCount[]
  byPage: MonitorAggregateCount[]
  bySource: MonitorAggregateCount[]
  byBrowser: MonitorAggregateCount[]
  /** 设备平台分布（来自脱敏设备画像）。 */
  byDevice: MonitorAggregateCount[]
  /** 慢接口排行：按路由统计超过慢请求阈值的接口调用次数。 */
  bySlowApi: MonitorAggregateCount[]
}

/** 事件分类枚举，供 zod 校验与前端筛选共用。 */
export const MONITOR_EVENT_CATEGORIES: readonly MonitorCategory[] = [
  'page',
  'route',
  'performance',
  'js-error',
  'resource-error',
  'api',
  'custom',
]

/** 事件来源枚举。 */
export const MONITOR_SOURCES: readonly MonitorSource[] = ['frontend', 'backend']

/** 前后端错误分页共同关注的错误分类。 */
export const MONITOR_ERROR_CATEGORIES: readonly MonitorCategory[] = ['js-error', 'resource-error']
