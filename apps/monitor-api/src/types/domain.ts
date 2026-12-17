/** 事件分类，与 SDK 的 MonitorCategory 保持一致。 */
export type MonitorCategory =
  'page' | 'route' | 'performance' | 'js-error' | 'resource-error' | 'api' | 'custom'

/** 页面维度信息，包含 SDK 会话层写入的生命周期时间。 */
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

/** 设备画像与浏览器指纹，字段与 SDK 的 MonitorDevice 保持一致。 */
export interface MonitorDevice {
  /** 16 位十六进制指纹散列，不含 IP / Cookie / 账号信息。 */
  fingerprint: string
  userAgent?: string
  platform?: string
  language?: string
  timezone?: string
  screen?: string
  viewport?: string
  devicePixelRatio?: number
  colorDepth?: number
  hardwareConcurrency?: number
  touch: boolean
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
  app: string
  appId?: string
  environment: string
  timestamp: string
  /** 错误唯一 ID：客户端用于会话去重，服务端用于聚合相同错误。 */
  errorId?: string
  device?: MonitorDevice
  page?: MonitorPage
  durationMs?: number
  statusCode?: number
  success?: boolean
  method?: string
  metric?: MonitorMetric
  error?: MonitorError
  custom?: MonitorCustom
}
