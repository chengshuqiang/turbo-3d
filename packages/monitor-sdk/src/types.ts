export type MonitorCategory =
  'page' | 'route' | 'performance' | 'js-error' | 'resource-error' | 'api' | 'custom'

export interface MonitorEvent {
  id: string
  category: MonitorCategory
  app: string
  environment: string
  timestamp: string
  page?: {
    title?: string
    path?: string
    routeName?: string
    referrerOrigin?: string
  }
  durationMs?: number
  statusCode?: number
  success?: boolean
  method?: string
  metric?: {
    name: string
    value: number
    unit: string
  }
  error?: {
    name: string
    message: string
  }
  custom?: {
    name: string
    properties?: Record<string, string | number | boolean | null>
  }
}

export interface RouterLocationLike {
  fullPath?: string
  path?: string
  name?: unknown
}

export interface RouterAdapter {
  afterEach(
    callback: (to: RouterLocationLike, from: RouterLocationLike) => void,
  ): void | (() => void)
  currentRoute?: { value?: RouterLocationLike }
}

export type VueErrorHandler = (error: unknown, instance: unknown, info: string) => void

export interface VueAppAdapter {
  config: {
    // 使用方法签名以兼容 Vue 更窄的 ComponentPublicInstance 实例参数。
    errorHandler?(error: unknown, instance: unknown, info: string): void
  }
}

export interface MonitorOptions {
  baseUrl: string
  enabled?: boolean
  application: string
  environment: string
  sampleRate?: number
  flushIntervalMs?: number
  batchSize?: number
  maxQueueSize?: number
  capturePerformance?: boolean
  captureErrors?: boolean
  captureApi?: boolean
  router?: RouterAdapter
  vueApp?: VueAppAdapter
  fetch?: typeof fetch
  XMLHttpRequest?: typeof XMLHttpRequest
}

export interface TrackEvent {
  category: MonitorCategory
  durationMs?: number
  statusCode?: number
  success?: boolean
  method?: string
  metric?: MonitorEvent['metric']
  error?: MonitorEvent['error']
  custom?: MonitorEvent['custom']
  page?: MonitorEvent['page']
}
