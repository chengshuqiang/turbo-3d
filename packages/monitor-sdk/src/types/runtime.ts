/** SDK 内部运行时契约：采集器、队列与会话之间的类型。 */

import type { MonitorDevice } from './device.js'
import type { MonitorPage, TrackEvent } from './event.js'
import type { ResolvedMonitorOptions, RouterLocationLike, StorageLike } from './options.js'

/** 采集器返回的卸载函数。 */
export type Cleanup = () => void

/** 路由切换回调参数。 */
export interface RouteChangeHooks {
  change(to: RouterLocationLike, from: RouterLocationLike): void
}

/** 网络采集器依赖：允许注入时钟与 fetch/XHR 以支持测试。 */
export interface NetworkCollectorOptions {
  sink: EventSink
  clock?: (() => number) | undefined
  fetch?: typeof fetch | undefined
  XMLHttpRequest?: typeof XMLHttpRequest | undefined
}

/** 单个 XHR 请求的进行中状态。 */
export interface XhrRequestState {
  method: string
  startedAt: number
}

/** 页面生命周期回调。 */
export interface PageLifecycleHooks {
  leave(): void
  resume(): void
}

/** 事件队列入参。 */
export interface EventQueueOptions {
  baseUrl: string
  batchSize: number
  maxQueueSize: number
  sampleRate: number
  fetch?: typeof fetch | undefined
}

/** 事件工厂上下文：应用与环境的稳定标识，以及一次性采集的设备画像。 */
export interface EventFactoryContext {
  appName: string
  appId: string
  environment: string
  device?: MonitorDevice | undefined
}

/** 页面会话依赖：存储与时钟可注入，便于测试刷新判定。 */
export interface PageSessionDependencies {
  storage?: StorageLike | undefined
  now?: (() => number) | undefined
}

/** 只暴露上报能力的接收端，采集器不直接依赖队列实现。 */
export interface EventSink {
  track(input: TrackEvent): void
}

/** 采集器与主流程共享的上下文。 */
export interface MonitorContext extends EventSink {
  readonly options: ResolvedMonitorOptions
  flush(): Promise<void>
  currentPage(route?: RouterLocationLike): MonitorPage
  leave(): void
  resume(): void
  isRunning(): boolean
}
