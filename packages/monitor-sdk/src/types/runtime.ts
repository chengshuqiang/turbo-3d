/** SDK 内部运行时契约：采集器、队列与会话之间的类型。 */

import type { MonitorDevice } from './device.ts'
import type { MonitorSource, TrackEvent } from './event.ts'
import type { StorageLike, RouterLocationLike } from './options.ts'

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

/** 事件队列的上报通道：由内核注入，可替换为 beacon / XHR / fetch。 */
export interface EventTransport {
  send(url: string, body: string): Promise<boolean>
}

/** 事件队列入参。 */
export interface EventQueueOptions {
  baseUrl: string
  batchSize: number
  maxQueueSize: number
  sampleRate: number
  transport: EventTransport
}

/** 事件工厂上下文：应用与环境的稳定标识，以及一次性采集的设备画像。 */
export interface EventFactoryContext {
  appName: string
  appId: string
  environment: string
  /** 事件来源，浏览器 SDK 固定为 frontend。 */
  source: MonitorSource
  /** 发布版本号，供后续 source map 反解。 */
  release?: string | undefined
  device?: MonitorDevice | undefined
}

/** 每条事件的链路上下文：会话级与页面级标识，由内核在创建事件时注入。 */
export interface EventRuntimeContext {
  sessionId?: string | undefined
  traceId?: string | undefined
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

/** 错误采集器的接收端：统一走内核的错误上报（带 errorId 与会话去重）。 */
export interface ErrorEventSink {
  reportError(input: TrackEvent): void
}
