import type { MonitorEvent, MonitorSource } from '@3d-studio/shared'

/** Node SDK 配置。 */
export interface NodeMonitorOptions {
  /** monitor-api 地址，SDK 请求 `<baseUrl>/api/v1/events`。 */
  baseUrl: string
  /** 关闭后不采集也不上报。 */
  enabled?: boolean
  appName: string
  appId?: string
  environment: string
  /** 发布版本，随事件上报供 source map 反解。 */
  release?: string
  batchSize?: number
  reportIntervalMs?: number
  maxQueueSize?: number
  /** 慢请求阈值，超过后额外上报一条 performance 事件。 */
  slowRequestThresholdMs?: number
  /** 是否采集进程内存与 CPU。 */
  captureProcessMetrics?: boolean
  processMetricsIntervalMs?: number
  fetch?: typeof fetch
}

/** 归一化后的配置，所有可选项都已填充默认值。 */
export interface ResolvedNodeMonitorOptions extends NodeMonitorOptions {
  enabled: boolean
  appId: string
  batchSize: number
  reportIntervalMs: number
  maxQueueSize: number
  slowRequestThresholdMs: number
  captureProcessMetrics: boolean
  processMetricsIntervalMs: number
}

/** 内部事件工厂上下文。 */
export interface NodeEventContext {
  appName: string
  appId: string
  environment: string
  source: MonitorSource
  release?: string
}

/** 事件入参：只允许 SDK 采集到的后端字段。 */
export interface BackendTrackEvent {
  category: MonitorEvent['category']
  error?: MonitorEvent['error']
  metric?: MonitorEvent['metric']
  method?: string
  statusCode?: number
  success?: boolean
  durationMs?: number
  page?: MonitorEvent['page']
}

/** Express 请求的最小结构，避免 SDK 依赖 express 类型。 */
export interface NodeRequestLike {
  method?: string
  originalUrl?: string
  url?: string
  route?: { path?: string }
  baseUrl?: string
  path?: string
}

/** Express 响应的最小结构。 */
export interface NodeResponseLike {
  statusCode: number
  once(event: 'finish' | 'close', listener: () => void): unknown
}

export type NodeNextFunction = (error?: unknown) => void

/** Express 普通中间件签名。 */
export type NodeRequestHandler = (
  request: NodeRequestLike,
  response: NodeResponseLike,
  next: NodeNextFunction,
) => void

/** Express 错误中间件签名（必须保留 4 个参数，Express 才识别为错误处理）。 */
export type NodeErrorHandler = (
  error: unknown,
  request: NodeRequestLike,
  response: NodeResponseLike,
  next: NodeNextFunction,
) => void

/** 事件队列配置。 */
export interface NodeEventQueueOptions {
  baseUrl: string
  batchSize: number
  maxQueueSize: number
  reportIntervalMs: number
  fetch: typeof fetch
}
