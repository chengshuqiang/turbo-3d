import type { MonitorPage, TrackEvent } from '../types/event.ts'
import type {
  MonitorOptions,
  ResolvedMonitorOptions,
  RouterLocationLike,
} from '../types/options.ts'
import type { MonitorPlugin } from '../types/plugin.ts'
import { MonitorKernel } from './kernel.ts'
import { createApiPlugin } from '../plugins/api.ts'
import { createBrowserErrorPlugin, createVueErrorPlugin } from '../plugins/errors.ts'
import { createPagePlugin } from '../plugins/page.ts'
import { createPerformancePlugin } from '../plugins/performance.ts'

/**
 * SDK 实例：内核 + 默认插件。
 *
 * 内核负责配置、事件格式化、页面会话与上报通道；
 * 错误、性能、接口等能力按配置挂载为插件，也可以再 `use()` 自定义插件。
 * 所有插桩失败都会被吞掉，不能影响业务代码。
 */
export class BrowserMonitor {
  private readonly kernel: MonitorKernel

  constructor(options: MonitorOptions) {
    this.kernel = new MonitorKernel(options)
    this.kernel.use(createPagePlugin())
    const vueApp = this.kernel.options.vueApp
    if (vueApp) this.kernel.use(createVueErrorPlugin(vueApp))
    if (this.kernel.options.captureErrors) this.kernel.use(createBrowserErrorPlugin())
    if (this.kernel.options.capturePerformance) this.kernel.use(createPerformancePlugin())
    if (this.kernel.options.captureApi) this.kernel.use(createApiPlugin())
  }

  get options(): ResolvedMonitorOptions {
    return this.kernel.options
  }

  get isStarted(): boolean {
    return this.kernel.isStarted
  }

  get queueSize(): number {
    return this.kernel.queueSize
  }

  get droppedCount(): number {
    return this.kernel.droppedCount
  }

  /** 挂载自定义插件；需在 start 之前调用。 */
  use(plugin: MonitorPlugin): this {
    this.kernel.use(plugin)
    return this
  }

  start(): void {
    this.kernel.start()
  }

  stop(): void {
    this.kernel.stop()
  }

  isRunning(): boolean {
    return this.kernel.isRunning()
  }

  track(input: TrackEvent): void {
    this.kernel.track(input)
  }

  /**
   * React 错误边界接入：由业务侧边界组件调用，SDK 不依赖 React 运行时。
   * `componentStack` 并进 `error.stack`，大屏可按调用链定位渲染错误。
   */
  captureReactError(error: unknown, componentStack?: string): void {
    this.kernel.captureReactError(error, componentStack)
  }

  flush(): Promise<void> {
    return this.kernel.flush()
  }

  currentPage(route?: RouterLocationLike): MonitorPage {
    return this.kernel.currentPage(route)
  }

  leave(persist = true): void {
    this.kernel.leave(persist)
  }

  resume(): void {
    this.kernel.resume()
  }
}
