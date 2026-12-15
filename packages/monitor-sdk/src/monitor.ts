import { sanitizeCustom, sanitizePage, sanitizeText } from './privacy.js'
import {
  DEFAULT_BATCH_SIZE,
  DEFAULT_FLUSH_INTERVAL_MS,
  DEFAULT_MAX_QUEUE_SIZE,
  MAX_APPLICATION_LENGTH,
  MAX_BATCH_SIZE_LIMIT,
  MAX_ENVIRONMENT_LENGTH,
  MAX_ERROR_NAME_LENGTH,
  MAX_FLUSH_INTERVAL_MS,
  MAX_METHOD_LENGTH,
  MAX_METRIC_NAME_LENGTH,
  MAX_METRIC_UNIT_LENGTH,
  MAX_QUEUE_SIZE_LIMIT,
  PERFORMANCE_METRICS,
} from './constant.js'
import type {
  MonitorEvent,
  MonitorOptions,
  RouterLocationLike,
  TrackEvent,
  VueAppAdapter,
  VueErrorHandler,
} from './types.js'

type Cleanup = () => void
type XhrRequestState = { startedAt: number; method: string }

function boundedInteger(value: number | undefined, fallback: number, max: number): number {
  if (!Number.isFinite(value)) return fallback
  return Math.max(1, Math.min(Math.floor(value as number), max))
}

function safeNow(): number {
  try {
    return typeof performance !== 'undefined' ? performance.now() : Date.now()
  } catch {
    return Date.now()
  }
}

function errorDetails(error: unknown): { name: string; message: string } {
  if (error instanceof Error) {
    return {
      name: sanitizeText(error.name || 'Error', MAX_ERROR_NAME_LENGTH) || 'Error',
      message: sanitizeText(error.message),
    }
  }
  return { name: 'Error', message: 'An unhandled error occurred' }
}

function routePath(location: RouterLocationLike | undefined): string | undefined {
  if (!location) return undefined
  const path = typeof location.path === 'string' ? location.path : location.fullPath
  if (typeof path !== 'string') return undefined
  try {
    return new URL(path, 'https://monitor.invalid').pathname
  } catch {
    return path.split(/[?#]/, 1)[0]
  }
}

function routeName(location: RouterLocationLike | undefined): string | undefined {
  return typeof location?.name === 'string' ? location.name : undefined
}

function addListener(
  target: EventTarget | undefined,
  type: string,
  listener: EventListener,
  options?: AddEventListenerOptions | boolean,
): Cleanup {
  if (!target || typeof target.addEventListener !== 'function') return () => {}
  try {
    target.addEventListener(type, listener, options)
    return () => {
      try {
        target.removeEventListener(type, listener, options)
      } catch {
        // Teardown must not interrupt application shutdown.
      }
    }
  } catch {
    return () => {}
  }
}

export class BrowserMonitor {
  private readonly options: Required<
    Pick<
      MonitorOptions,
      | 'application'
      | 'environment'
      | 'sampleRate'
      | 'flushIntervalMs'
      | 'batchSize'
      | 'maxQueueSize'
      | 'capturePerformance'
      | 'captureErrors'
      | 'captureApi'
    >
  > &
    MonitorOptions
  private readonly queue: MonitorEvent[] = []
  private readonly cleanups: Cleanup[] = []
  private readonly xhrStates = new WeakMap<XMLHttpRequest, XhrRequestState>()
  private readonly xhrMethods = new WeakMap<XMLHttpRequest, string>()
  private readonly capturedPerformanceMetrics = new Set<string>()
  private timer: ReturnType<typeof setInterval> | undefined
  private pageStartedAt = 0
  private pageEnded = false
  private started = false
  private flushTask: Promise<void> | undefined
  private droppedEvents = 0
  private readonly transportFetch: typeof fetch | undefined

  constructor(options: MonitorOptions) {
    this.options = {
      ...options,
      application: sanitizeText(options.application, MAX_APPLICATION_LENGTH) || 'unknown',
      environment: sanitizeText(options.environment, MAX_ENVIRONMENT_LENGTH) || 'unknown',
      sampleRate:
        typeof options.sampleRate === 'number' && Number.isFinite(options.sampleRate)
          ? Math.max(0, Math.min(1, options.sampleRate))
          : 1,
      flushIntervalMs: boundedInteger(
        options.flushIntervalMs,
        DEFAULT_FLUSH_INTERVAL_MS,
        MAX_FLUSH_INTERVAL_MS,
      ),
      batchSize: boundedInteger(options.batchSize, DEFAULT_BATCH_SIZE, MAX_BATCH_SIZE_LIMIT),
      maxQueueSize: boundedInteger(
        options.maxQueueSize,
        DEFAULT_MAX_QUEUE_SIZE,
        MAX_QUEUE_SIZE_LIMIT,
      ),
      capturePerformance: options.capturePerformance ?? true,
      captureErrors: options.captureErrors ?? true,
      captureApi: options.captureApi ?? false,
    }
    this.transportFetch =
      options.fetch ??
      (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined)
  }

  get isStarted(): boolean {
    return this.started
  }

  get queueSize(): number {
    return this.queue.length
  }

  get droppedCount(): number {
    return this.droppedEvents
  }

  start(): void {
    if (this.started || this.options.enabled === false) return
    this.started = true
    this.pageStartedAt = safeNow()
    this.pageEnded = false
    this.safely(() => this.attachPageLifecycle())
    this.safely(() => this.attachVisibility())
    this.safely(() => this.attachRouter())
    const vueApp = this.options.vueApp
    if (vueApp) this.safely(() => this.attachVueApp(vueApp))
    if (this.options.captureErrors) this.safely(() => this.attachErrors())
    if (this.options.capturePerformance) this.safely(() => this.captureBasicPerformance())
    if (this.options.captureApi) this.safely(() => this.patchNetwork())
    this.track({ category: 'page', page: this.currentPage() })
    this.safely(() => {
      this.timer = setInterval(() => {
        void this.flush()
      }, this.options.flushIntervalMs)
    })
  }

  stop(): void {
    if (!this.started) return
    if (!this.pageEnded) {
      this.track({
        category: 'page',
        page: this.currentPage(this.options.router?.currentRoute?.value),
        durationMs: Math.max(0, Math.round(safeNow() - this.pageStartedAt)),
      })
      this.pageEnded = true
    }
    this.started = false
    if (this.timer !== undefined) clearInterval(this.timer)
    this.timer = undefined
    for (const cleanup of this.cleanups.splice(0).reverse()) {
      try {
        cleanup()
      } catch {
        // A cleanup failure must not prevent restoration of other patches.
      }
    }
    void this.flush()
  }

  track(input: TrackEvent): void {
    this.safely(() => this.enqueue(input))
  }

  private enqueue(input: TrackEvent): void {
    if (this.options.enabled === false) return
    if (this.options.sampleRate < 1 && Math.random() >= this.options.sampleRate) return
    if (this.queue.length >= this.options.maxQueueSize) {
      this.queue.shift()
      this.droppedEvents += 1
    }
    const event: MonitorEvent = {
      id: this.createId(),
      category: input.category,
      app: this.options.application,
      environment: this.options.environment,
      timestamp: new Date().toISOString(),
    }
    const page = sanitizePage(input.page)
    const custom = sanitizeCustom(input.custom)
    const error = input.error
      ? {
          name: sanitizeText(input.error.name, MAX_ERROR_NAME_LENGTH) || 'Error',
          message: sanitizeText(input.error.message),
        }
      : undefined
    if (page) event.page = page
    if (typeof input.durationMs === 'number' && Number.isFinite(input.durationMs)) {
      event.durationMs = Math.max(0, Math.round(input.durationMs))
    }
    if (typeof input.statusCode === 'number' && Number.isFinite(input.statusCode)) {
      event.statusCode = Math.max(0, Math.floor(input.statusCode))
    }
    if (typeof input.success === 'boolean') event.success = input.success
    if (typeof input.method === 'string') {
      const method = input.method
        .replace(/[^a-z]/gi, '')
        .toUpperCase()
        .slice(0, MAX_METHOD_LENGTH)
      if (method) event.method = method
    }
    if (input.metric && Number.isFinite(input.metric.value)) {
      event.metric = {
        name: sanitizeText(input.metric.name, MAX_METRIC_NAME_LENGTH) || 'unknown',
        value: input.metric.value,
        unit: sanitizeText(input.metric.unit, MAX_METRIC_UNIT_LENGTH) || 'ms',
      }
    }
    if (error) event.error = error
    if (custom) event.custom = custom
    this.queue.push(event)
    if (this.queue.length >= this.options.batchSize) void this.flush()
  }

  flush(): Promise<void> {
    if (this.flushTask) {
      return this.flushTask.then(() => (this.queue.length > 0 ? this.flush() : undefined))
    }
    const fetcher = this.transportFetch
    if (this.queue.length === 0 || !fetcher) return Promise.resolve()
    const batchCount = Math.ceil(this.queue.length / this.options.batchSize)
    const task = this.flushBatches(batchCount, fetcher)
      .catch(() => false)
      .then((succeeded) => {
        this.flushTask = undefined
        if (succeeded && this.queue.length >= this.options.batchSize) {
          void this.flush()
        }
      })
    this.flushTask = task
    return task
  }

  private async flushBatches(batchCount: number, fetcher: typeof fetch): Promise<boolean> {
    for (let index = 0; index < batchCount && this.queue.length > 0; index += 1) {
      const batch = this.queue.splice(0, this.options.batchSize)
      try {
        const base = this.options.baseUrl.replace(/\/+$/, '')
        const response = await fetcher(`${base}/api/v1/events`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'omit',
          keepalive: true,
          body: JSON.stringify({ events: batch }),
        })
        if (!response.ok) throw new Error('Monitor transport rejected the batch')
      } catch {
        this.restoreFailedBatch(batch)
        return false
      }
    }
    return true
  }

  private attachVueApp(app: VueAppAdapter): void {
    const config = app?.config
    if (!config || typeof config !== 'object') return
    const previous = config.errorHandler
    const wrapper: VueErrorHandler = (error, instance, info) => {
      const details = errorDetails(error)
      this.track({
        category: 'js-error',
        error: {
          ...details,
          message: `${details.message}${info ? ` (${sanitizeText(info, MAX_ERROR_NAME_LENGTH)})` : ''}`,
        },
      })
      previous?.(error, instance, info)
    }
    config.errorHandler = wrapper
    this.cleanups.push(() => {
      if (config.errorHandler !== wrapper) return
      if (previous === undefined) delete config.errorHandler
      else config.errorHandler = previous
    })
  }

  private createId(): string {
    try {
      if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return crypto.randomUUID()
      }
    } catch {
      // Use the time-based fallback when secure randomness is unavailable.
    }
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
  }

  private safely(action: () => void): void {
    try {
      action()
    } catch {
      // Instrumentation failures must not escape into application code.
    }
  }

  private currentPage(
    route: RouterLocationLike | undefined = this.options.router?.currentRoute?.value,
  ): MonitorEvent['page'] {
    const page: NonNullable<MonitorEvent['page']> = {}
    try {
      if (typeof document !== 'undefined' && document.title) page.title = document.title
      if (typeof location !== 'undefined') page.path = location.pathname
      if (typeof document !== 'undefined' && document.referrer) {
        page.referrerOrigin = new URL(document.referrer).origin
      }
    } catch {
      // Ignore unavailable or malformed browser metadata.
    }
    const path = routePath(route)
    if (path) page.path = path
    const name = routeName(route)
    if (name) page.routeName = name
    return page
  }

  private attachPageLifecycle(): void {
    if (typeof window === 'undefined') return
    const leave = () => {
      if (!this.started || this.pageEnded) return
      this.pageEnded = true
      this.track({
        category: 'page',
        page: this.currentPage(),
        durationMs: Math.max(0, Math.round(safeNow() - this.pageStartedAt)),
      })
      void this.flush()
    }
    this.cleanups.push(addListener(window, 'pagehide', leave))
    this.cleanups.push(addListener(window, 'beforeunload', leave))
    if (
      this.options.capturePerformance &&
      typeof document !== 'undefined' &&
      document.readyState !== 'complete'
    ) {
      this.cleanups.push(
        addListener(window, 'load', () => this.captureBasicPerformance(), { once: true }),
      )
    }
    this.cleanups.push(
      addListener(window, 'pageshow', (event) => {
        if (!(event as PageTransitionEvent).persisted) return
        this.pageStartedAt = safeNow()
        this.pageEnded = false
        this.track({ category: 'page', page: this.currentPage() })
      }),
    )
  }

  private attachVisibility(): void {
    if (typeof document === 'undefined') return
    this.cleanups.push(
      addListener(document, 'visibilitychange', () => {
        this.track({
          category: 'custom',
          custom: {
            name: 'visibility',
            properties: { hidden: document.visibilityState === 'hidden' },
          },
        })
        if (document.visibilityState === 'hidden') void this.flush()
      }),
    )
  }

  private attachRouter(): void {
    const router = this.options.router
    if (!router || typeof router.afterEach !== 'function') return
    try {
      const remove = router.afterEach((to, from) => {
        const nextName = routeName(to)
        const path = routePath(to)
        const now = safeNow()
        this.track({
          category: 'page',
          page: this.currentPage(from),
          durationMs: Math.max(0, Math.round(now - this.pageStartedAt)),
        })
        this.track({
          category: 'route',
          page: {
            ...(path ? { path } : {}),
            ...(nextName ? { routeName: nextName } : {}),
          },
        })
        this.pageStartedAt = now
        this.pageEnded = false
        this.track({ category: 'page', page: this.currentPage(to) })
      })
      if (typeof remove === 'function') this.cleanups.push(remove)
    } catch {
      // Routing instrumentation is optional.
    }
  }

  private attachErrors(): void {
    if (typeof window === 'undefined') return
    this.cleanups.push(
      addListener(
        window,
        'error',
        ((event: ErrorEvent) => {
          if (event.error || event.message) {
            this.track({
              category: 'js-error',
              error: event.error
                ? errorDetails(event.error)
                : { name: 'Error', message: sanitizeText(event.message) },
            })
          } else {
            this.track({
              category: 'resource-error',
              error: { name: 'ResourceError', message: 'A resource failed to load' },
            })
          }
        }) as EventListener,
        true,
      ),
    )
    this.cleanups.push(
      addListener(window, 'unhandledrejection', ((event: PromiseRejectionEvent) => {
        this.track({
          category: 'js-error',
          error: errorDetails(event.reason),
        })
      }) as EventListener),
    )
  }

  private captureBasicPerformance(): void {
    if (typeof performance === 'undefined') return
    try {
      const timing = performance.getEntriesByType('navigation')[0] as
        PerformanceNavigationTiming | undefined
      if (timing) {
        for (const metric of PERFORMANCE_METRICS) {
          const value = timing[metric.field]
          if (
            Number.isFinite(value) &&
            value > 0 &&
            !this.capturedPerformanceMetrics.has(metric.name)
          ) {
            this.capturedPerformanceMetrics.add(metric.name)
            this.track({
              category: 'performance',
              metric: { name: metric.name, value, unit: 'ms' },
            })
          }
        }
      }
    } catch {
      // Performance APIs vary across browsers and privacy modes.
    }
  }

  private patchNetwork(): void {
    this.patchFetch()
    this.patchXhr()
  }

  private patchFetch(): void {
    const target = globalThis as typeof globalThis & { fetch?: typeof fetch }
    const original = target.fetch
    if (typeof original !== 'function') return
    const recordApi = this.recordApi.bind(this)
    const wrapped: typeof fetch = function (
      this: typeof globalThis,
      input: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> {
      const startedAt = safeNow()
      const method =
        init?.method ??
        (typeof Request !== 'undefined' && input instanceof Request ? input.method : 'GET')
      let result: Promise<Response>
      try {
        result = original.call(this, input, init)
      } catch (error) {
        recordApi(method, startedAt, undefined, false)
        throw error
      }
      return result.then(
        (response) => {
          recordApi(method, startedAt, response.status, response.ok)
          return response
        },
        (error: unknown) => {
          recordApi(method, startedAt, undefined, false)
          throw error
        },
      )
    }
    try {
      target.fetch = wrapped
    } catch {
      return
    }
    this.cleanups.push(() => {
      if (target.fetch === wrapped) target.fetch = original
    })
  }

  private patchXhr(): void {
    const Xhr = this.options.XMLHttpRequest ?? globalThis.XMLHttpRequest
    const prototype = Xhr?.prototype
    if (
      !prototype ||
      typeof prototype.open !== 'function' ||
      typeof prototype.send !== 'function'
    ) {
      return
    }
    const originalOpen = prototype.open
    const originalSend = prototype.send
    const recordApi = this.recordApi.bind(this)
    const xhrStates = this.xhrStates
    const xhrMethods = this.xhrMethods
    const wrappedOpen: XMLHttpRequest['open'] = function (
      this: XMLHttpRequest,
      method: string,
      url: string | URL,
      async?: boolean,
      username?: string | null,
      password?: string | null,
    ): void {
      xhrMethods.set(this, typeof method === 'string' ? method : 'GET')
      originalOpen.call(this, method, url, async ?? true, username ?? null, password ?? null)
    }
    const wrappedSend: XMLHttpRequest['send'] = function (
      this: XMLHttpRequest,
      body?: Document | XMLHttpRequestBodyInit | null,
    ): void {
      const method = xhrMethods.get(this) ?? 'GET'
      const startedAt = safeNow()
      let onLoadEnd: (() => void) | undefined
      try {
        xhrStates.set(this, { method, startedAt })
        onLoadEnd = () => {
          const state = xhrStates.get(this)
          if (!state) return
          xhrStates.delete(this)
          recordApi(
            state.method,
            state.startedAt,
            this.status,
            this.status >= 200 && this.status < 400,
          )
        }
        this.addEventListener('loadend', onLoadEnd, { once: true })
      } catch {
        xhrStates.delete(this)
      }
      try {
        originalSend.call(this, body)
      } catch (error) {
        if (onLoadEnd) {
          try {
            this.removeEventListener('loadend', onLoadEnd)
          } catch {
            // Preserve the original XHR send error.
          }
        }
        xhrStates.delete(this)
        recordApi(method, startedAt, undefined, false)
        throw error
      }
    }
    try {
      prototype.open = wrappedOpen
      prototype.send = wrappedSend
    } catch {
      if (prototype.open === wrappedOpen) prototype.open = originalOpen
      if (prototype.send === wrappedSend) prototype.send = originalSend
      return
    }
    this.cleanups.push(() => {
      if (prototype.open === wrappedOpen) prototype.open = originalOpen
      if (prototype.send === wrappedSend) prototype.send = originalSend
    })
  }

  private recordApi(
    method: string,
    startedAt: number,
    statusCode: number | undefined,
    success: boolean,
  ): void {
    this.safely(() =>
      this.track({
        category: 'api',
        method,
        durationMs: Math.max(0, Math.round(safeNow() - startedAt)),
        ...(typeof statusCode === 'number' ? { statusCode } : {}),
        success,
      }),
    )
  }

  private restoreFailedBatch(batch: MonitorEvent[]): void {
    const available = Math.max(0, this.options.maxQueueSize - this.queue.length)
    const restored = available > 0 ? batch.slice(-available) : []
    if (restored.length < batch.length) this.droppedEvents += batch.length - restored.length
    this.queue.unshift(...restored)
  }
}
