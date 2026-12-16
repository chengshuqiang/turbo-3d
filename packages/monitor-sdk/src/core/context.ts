import type { MonitorPage, TrackEvent } from '../types/event.js'
import type { ResolvedMonitorOptions, RouterLocationLike } from '../types/options.js'
import type { PageSession } from './page-session.js'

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

export type { MonitorPage, PageSession, TrackEvent }
