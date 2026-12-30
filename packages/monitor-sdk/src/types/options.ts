export interface RouterLocationLike {
  fullPath?: string
  path?: string
  name?: unknown
}

/** 与 Vue Router 结构兼容的最小适配器，避免 SDK 绑定具体路由实现。 */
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

/** React Router 的 location 形状，仅取定位所需字段。 */
export interface ReactRouterLocation {
  pathname: string
  search?: string
  hash?: string
  key?: string
}

/**
 * React Router 适配器：业务侧注入订阅函数即可接入，SDK 不依赖 react-router。
 * `subscribe` 返回取消订阅函数，通常在 `useLocation()` 的 effect 中实现。
 */
export interface ReactRouterAdapter {
  subscribe(listener: (location: ReactRouterLocation) => void): () => void
}

/** 刷新判定标记使用的最小存储接口，默认取浏览器 sessionStorage。 */
export interface StorageLike {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

export interface MonitorOptions {
  /** 监控服务地址，SDK 会请求 `<baseUrl>/api/v1/events`。 */
  baseUrl: string
  /** 关闭后 SDK 不采集也不上报。 */
  enabled?: boolean
  /** 应用名，落到事件的 `app` 字段。 */
  appName: string
  /** 应用标识，落到事件的 `appId` 字段，便于多应用区分。 */
  appId?: string
  /** 运行环境，例如 production / staging / local。 */
  environment: string
  /** 采样率，0~1。 */
  sampleRate?: number
  /** 批量上报间隔，单位毫秒。 */
  reportIntervalMs?: number
  /** 单批上报事件数。 */
  batchSize?: number
  /** 本地队列上限，超出后丢弃最旧事件。 */
  maxQueueSize?: number
  capturePerformance?: boolean
  captureErrors?: boolean
  /** 是否采集浏览器指纹与设备画像，默认开启。 */
  captureDevice?: boolean
  /** 是否采集 fetch / XMLHttpRequest 耗时，默认关闭。 */
  captureApi?: boolean
  /** API 数据本地暂存条数：攒够后触发一次上报，默认 10。 */
  apiBatchSize?: number
  /** 发布版本号，随事件上报，供 source map 反解与版本对比使用。 */
  release?: string
  router?: RouterAdapter
  /** React Router 适配器（React 应用使用），与 `router` 二选一。 */
  reactRouter?: ReactRouterAdapter
  vueApp?: VueAppAdapter
  fetch?: typeof fetch
  XMLHttpRequest?: typeof XMLHttpRequest
  /** 自定义 sendBeacon，返回 false 时 SDK 降级为 XMLHttpRequest。 */
  sendBeacon?: (url: string, data: Blob) => boolean
  /** 刷新判定标记的存储实现，默认 sessionStorage。 */
  sessionStorage?: StorageLike
}

/** 归一化后的运行期配置，所有可选配置都已填充默认值。 */
export interface ResolvedMonitorOptions extends MonitorOptions {
  enabled: boolean
  appId: string
  sampleRate: number
  reportIntervalMs: number
  batchSize: number
  maxQueueSize: number
  capturePerformance: boolean
  captureErrors: boolean
  captureDevice: boolean
  captureApi: boolean
  apiBatchSize: number
}
