import { collectBrowserErrors, collectVueErrors } from '../collectors/errors.js'
import { collectPageLifecycle } from '../collectors/lifecycle.js'
import { collectNavigationTiming } from '../collectors/performance.js'
import { collectNetwork } from '../collectors/network.js'
import { collectRouter } from '../collectors/router.js'
import { collectVisibility } from '../collectors/visibility.js'
import type { MonitorPage, TrackEvent } from '../types/event.js'
import type {
  MonitorOptions,
  ResolvedMonitorOptions,
  RouterLocationLike,
} from '../types/options.js'
import type { Cleanup, EventFactoryContext, MonitorContext } from '../types/runtime.js'
import { resolveDeviceProfile } from '../utils/device.js'
import { resolveSessionStorage } from '../utils/storage.js'
import { routeName, routePath } from '../utils/route.js'
import { EventQueue } from './event-queue.js'
import { createEvent } from './event-factory.js'
import { PageSession } from './page-session.js'
import { resolveMonitorOptions } from './resolve-options.js'

/**
 * 浏览器监控主入口：编排采集器、页面会话与上报队列。
 * 所有插桩失败都会被吞掉，不能影响业务代码。
 */
export class BrowserMonitor implements MonitorContext {
  readonly options: ResolvedMonitorOptions
  private readonly session: PageSession
  private readonly queue: EventQueue
  private readonly cleanups: Cleanup[] = []
  private readonly eventContext: EventFactoryContext
  private timer: ReturnType<typeof setInterval> | undefined
  private running = false

  constructor(options: MonitorOptions) {
    this.options = resolveMonitorOptions(options)
    this.session = new PageSession({ storage: resolveSessionStorage(options.sessionStorage) })
    this.queue = new EventQueue({
      baseUrl: this.options.baseUrl,
      batchSize: this.options.batchSize,
      maxQueueSize: this.options.maxQueueSize,
      sampleRate: this.options.sampleRate,
      fetch: this.options.fetch,
    })
    // 设备画像只在初始化时采集一次：窗口尺寸等易变信号不会让指纹抖动。
    const device = this.options.captureDevice ? resolveDeviceProfile() : undefined
    this.eventContext = {
      appName: this.options.appName,
      appId: this.options.appId,
      environment: this.options.environment,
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

  start(): void {
    if (this.running || !this.options.enabled) return
    this.running = true
    this.attachCollectors()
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
    for (const cleanup of this.cleanups.splice(0).reverse()) {
      try {
        cleanup()
      } catch {
        // 单个采集器的卸载失败不能阻断其余清理。
      }
    }
    void this.flush()
  }

  isRunning(): boolean {
    return this.running
  }

  track(input: TrackEvent): void {
    this.safely(() => {
      if (input.category !== 'page') {
        this.queue.push(createEvent(input, this.eventContext))
        return
      }
      const view = this.session.view()
      const event = createEvent(input, this.eventContext, view)
      if (view.leftAt) event.durationMs = view.durationMs
      this.queue.push(event)
    })
  }

  flush(): Promise<void> {
    return this.queue.flush()
  }

  currentPage(route?: RouterLocationLike): MonitorPage {
    const page: MonitorPage = {}
    try {
      if (typeof document !== 'undefined' && document.title) page.title = document.title
      if (typeof location !== 'undefined') page.path = location.pathname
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

  private attachCollectors(): void {
    this.safely(() =>
      this.cleanups.push(
        collectPageLifecycle({
          leave: () => this.leave(),
          resume: () => this.resume(),
        }),
      ),
    )
    this.safely(() => this.cleanups.push(collectVisibility(this, () => this.flush())))
    this.safely(() =>
      this.cleanups.push(
        collectRouter(this.options.router, {
          change: (to, from) => this.handleRouteChange(to, from),
        }),
      ),
    )
    const vueApp = this.options.vueApp
    if (vueApp) this.safely(() => this.cleanups.push(collectVueErrors(vueApp, this)))
    if (this.options.captureErrors) {
      this.safely(() => this.cleanups.push(collectBrowserErrors(this)))
    }
    if (this.options.capturePerformance) {
      this.safely(() => this.cleanups.push(collectNavigationTiming(this)))
    }
    if (this.options.captureApi) {
      this.safely(() =>
        this.cleanups.push(
          // 只插桩页面自身的 fetch，SDK 传输用的 fetch 不参与采集。
          collectNetwork({
            sink: this,
            XMLHttpRequest: this.options.XMLHttpRequest,
          }),
        ),
      )
    }
  }

  private handleRouteChange(to: RouterLocationLike, from: RouterLocationLike): void {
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

  private safely(action: () => void): void {
    try {
      action()
    } catch {
      // 监控自身的异常不能逃逸到业务代码。
    }
  }
}
