import type { MonitorDevice } from './device.ts'

/** 事件分类：页面、路由、性能、错误、接口与自定义。 */
export type MonitorCategory =
  'page' | 'route' | 'performance' | 'js-error' | 'resource-error' | 'api' | 'custom'

/**
 * 页面维度信息。
 * `name`、`enteredAt`、`leftAt`、`refreshAt`、`refreshCount` 只由 SDK 会话层写入，
 * 外部 `track()` 传入时会被忽略，避免伪造生命周期数据。
 */
export interface MonitorPage {
  /** 文档标题。 */
  title?: string
  /** 去掉查询串与 hash 的路径。 */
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

export interface MonitorEvent {
  id: string
  category: MonitorCategory
  /** 应用名，来自 options.appName。 */
  app: string
  /** 应用标识，来自 options.appId。 */
  appId?: string
  environment: string
  timestamp: string
  /** 设备画像与浏览器指纹，由 SDK 统一采集，业务入参不能伪造。 */
  device?: MonitorDevice
  /** 错误唯一 ID（16 位十六进制散列）：客户端去重，服务端聚合相同错误。 */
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

/** 业务侧手动上报的入参。 */
export interface TrackEvent {
  category: MonitorCategory
  page?: MonitorPage
  durationMs?: number
  statusCode?: number
  success?: boolean
  method?: string
  metric?: MonitorMetric
  error?: MonitorError
  custom?: MonitorCustom
}
