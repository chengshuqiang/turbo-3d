import { collectVisibility } from '../collectors/visibility.ts'
import type { MonitorPage, TrackEvent } from '../types/event.ts'
import type {
  MonitorOptions,
  ResolvedMonitorOptions,
  RouterLocationLike,
} from '../types/options.ts'
import type { KernelApi, MonitorPlugin, PluginCleanup, ReportMode } from '../types/plugin.ts'
import type { Cleanup, EventFactoryContext, EventRuntimeContext } from '../types/runtime.ts'
import { resolveDeviceProfile } from '../utils/device.ts'
import { noop } from '../utils/dom.ts'
import { createErrorId } from '../utils/error-id.ts'
import { describeReactError } from '../utils/error.ts'
import { routeName, routePath } from '../utils/route.ts'
import { resolveSessionStorage } from '../utils/storage.ts'
import { SessionErrorDeduplicator } from './dedupe.ts'
import { EventQueue } from './event-queue.ts'
import { createEvent } from './event-factory.ts'
import { PageSession } from './page-session.ts'
import { resolveMonitorOptions } from './resolve-options.ts'
import { resolveSessionId } from './session-id.ts'
import { MonitorTransport } from './transport.ts'

/**
 * SDK 内核：配置初始化、事件格式化、页面会话、队列与上报通道等公共基础逻辑。
 * 上层能力（错误、性能、接口…）以插件形式挂载，内核不感知具体业务。
 */
export class MonitorKernel implements KernelApi {
  readonly options: ResolvedMonitorOptions
  private readonly session: PageSession
  private readonly sessionId: string
  private readonly queue: EventQueue
  private readonly dedupe: SessionErrorDeduplicator
  private readonly plugins: MonitorPlugin[] = []
  private readonly pluginCleanups: PluginCleanup[] = []
  private readonly eventContext: EventFactoryContext
  private visibilityCleanup: Cleanup = noop
  private timer: ReturnType<typeof setInterval> | undefined
  private running = false

  constructor(options: MonitorOptions) {
    this.options = resolveMonitorOptions(options)
    const storage = resolveSessionStorage(options.sessionStorage)
    this.session = new PageSession({ storage })
    this.sessionId = resolveSessionId(storage)
    this.dedupe = new SessionErrorDeduplicator({ storage })
    this.queue = new EventQueue({
      baseUrl: this.options.baseUrl,
      batchSize: this.options.batchSize,
      maxQueueSize: this.options.maxQueueSize,
      sampleRate: this.options.sampleRate,
      transport: new MonitorTransport({
        fetch: this.options.fetch,
        XMLHttpRequest: this.options.XMLHttpRequest,
        sendBeacon: this.options.sendBeacon,
      }),
    })
    // 设备画像只在初始化时采集一次：窗口尺寸等易变信号不会让指纹抖动。
    const device = this.options.captureDevice ? resolveDeviceProfile() : undefined
    this.eventContext = {
      appName: this.options.appName,
      appId: this.options.appId,
      environment: this.options.environment,
      source: 'frontend',
      release: this.options.release,
      ...(device ? { device } : {}),
    }
  }

  get isStarted(): boolean {
    return this.running
  }

  get queueSize(): number {
    return this.queue.size
  }

  get droppedCount(): number {
    return this.queue.droppedCount
  }

  /** 注册插件：必须在 start 之前完成，重复注册按注册顺序安装。 */
  use(plugin: MonitorPlugin): void {
    this.plugins.push(plugin)
  }

  start(): void {
    if (this.running || !this.options.enabled) return
    this.running = true
    this.installPlugins()
    this.installVisibility()
    this.session.enterAfterReload(this.currentPage())
    this.track({ category: 'page', page: this.currentPage() })
    try {
      this.timer = setInterval(() => {
        void this.flush()
      }, this.options.reportIntervalMs)
    } catch {
      this.timer = undefined
    }
  }

  stop(): void {
    if (!this.running) return
    this.leave()
    this.running = false
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    this.visibilityCleanup()
    this.visibilityCleanup = noop
    for (const cleanup of this.pluginCleanups.splice(0).reverse()) {
      this.safely(() => cleanup())
    }
    void this.flush()
  }

  isRunning(): boolean {
    return this.running
  }

  /** 公共入口：PV、错误、自定义行为立即上报，接口数据走批量。 */
  track(input: TrackEvent): void {
    this.report(input, input.category === 'api' ? 'batch' : 'immediate')
  }

  report(input: TrackEvent, mode: ReportMode): void {
    this.safely(() => {
      const runtime = this.runtimeContext()
      if (input.category === 'page') {
        const view = this.session.view()
        const event = createEvent(input, this.eventContext, view, runtime)
        if (view.leftAt) event.durationMs = view.durationMs
        this.queue.push(event, mode === 'immediate')
        return
      }
      // 非页面类事件也注入当前页 title / 完整 url，便于定位错误与慢请求来源。
      const page = { ...this.currentPage(), ...input.page }
      this.queue.push(
        createEvent({ ...input, page }, this.eventContext, undefined, runtime),
        mode === 'immediate',
      )
    })
  }

  /** 错误上报：生成唯一 ID，同一会话内相同错误只上报一次。 */
  reportError(input: TrackEvent): void {
    this.safely(() => {
      const page = { ...this.currentPage(), ...input.page }
      const event = createEvent(
        {
          ...input,
          page,
          error: input.error ?? { name: 'Error', message: 'Unknown error' },
        },
        this.eventContext,
        undefined,
        this.runtimeContext(),
      )
      const error = event.error ?? { name: 'Error', message: 'Unknown error' }
      const errorId = createErrorId(event.category, error)
      event.errorId = errorId
      if (!this.dedupe.shouldReport(errorId)) {
        return
      }
      this.queue.push(event, true)
    })
  }

  /** React 错误边界接入：上报渲染错误，组件栈并入 error.stack。 */
  captureReactError(error: unknown, componentStack?: string): void {
    this.reportError({ category: 'js-error', error: describeReactError(error, componentStack) })
  }

  flush(): Promise<void> {
    return this.queue.flush()
  }

  currentPage(route?: RouterLocationLike): MonitorPage {
    const page: MonitorPage = {}
    try {
      if (typeof document !== 'undefined' && document.title) page.title = document.title
      if (typeof location !== 'undefined') {
        page.url = location.href
        page.path = location.pathname
      }
      if (typeof document !== 'undefined' && document.referrer) {
        page.referrerOrigin = document.referrer
      }
    } catch {
      // 浏览器信息不可用时忽略。
    }
    const active = route ?? this.options.router?.currentRoute?.value
    const path = routePath(active)
    if (path) page.path = path
    const name = routeName(active)
    if (name) page.routeName = name
    return page
  }

  /** 离开页面：写入会话标记并上报带 leftAt / durationMs 的 page 事件。 */
  leave(persist = true): void {
    if (!this.running || !this.session.active) return
    this.session.leave(persist)
    this.track({ category: 'page', page: this.currentPage() })
    void this.flush()
  }

  /** bfcache 恢复：撤销离开状态并补发进入事件。 */
  resume(): void {
    if (!this.running) return
    this.session.resume()
    this.track({ category: 'page', page: this.currentPage() })
  }

  routeChange(to: RouterLocationLike, from: RouterLocationLike): void {
    if (!this.running) return
    if (this.session.active) {
      this.session.leave(false)
      this.track({ category: 'page', page: this.currentPage(from) })
    }
    const routePage: MonitorPage = {}
    const path = routePath(to)
    const name = routeName(to)
    if (path) routePage.path = path
    if (name) routePage.routeName = name
    this.track({ category: 'route', page: routePage })
    const next = this.currentPage(to)
    this.session.enter(next)
    this.track({ category: 'page', page: next })
  }

  safely(action: () => void): void {
    try {
      action()
    } catch {
      // 监控自身的异常不能逃逸到业务代码。
    }
  }

  /** 链路上下文：会话级 ID 恒定，页面级 traceId 随路由切换更新。 */
  private runtimeContext(): EventRuntimeContext {
    return { sessionId: this.sessionId, traceId: this.session.traceId }
  }

  private installPlugins(): void {
    for (const plugin of this.plugins) {
      this.safely(() => {
        const cleanup = plugin.install(this)
        if (typeof cleanup === 'function') this.pluginCleanups.push(cleanup)
      })
    }
  }

  /** 页面可见性变化与关闭前统一 flush，避免事件滞留。 */
  private installVisibility(): void {
    this.visibilityCleanup = collectVisibility(this, () => this.flush())
  }
}
