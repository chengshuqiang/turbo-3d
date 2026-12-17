import type { MonitorPage, TrackEvent } from './event.ts'
import type { ResolvedMonitorOptions, RouterLocationLike } from './options.ts'

/** 上报模式：immediate 触发即发；batch 交给队列按批量阈值发送。 */
export type ReportMode = 'immediate' | 'batch'

/** 插件安装后返回的清理函数。 */
export type PluginCleanup = () => void

/** 插件可见的内核能力：只暴露采集与上报所需的最小动作。 */
export interface KernelApi {
  readonly options: ResolvedMonitorOptions
  isRunning(): boolean
  /** 格式化并上报一条事件。 */
  report(input: TrackEvent, mode: ReportMode): void
  /** 上报错误：生成 errorId 并做会话级去重。 */
  reportError(input: TrackEvent): void
  flush(): Promise<void>
  currentPage(route?: RouterLocationLike): MonitorPage
  leave(persist?: boolean): void
  resume(): void
  routeChange(to: RouterLocationLike, from: RouterLocationLike): void
  safely(action: () => void): void
}

/** 插件契约：每个上层能力（错误、性能、接口…）都是独立插件。 */
export interface MonitorPlugin {
  readonly name: string
  install(kernel: KernelApi): PluginCleanup | void
}
