import { randomUUID } from 'node:crypto'
import process from 'node:process'
import {
  API_CATEGORY,
  BACKEND_SOURCE,
  DEFAULT_BATCH_SIZE,
  DEFAULT_MAX_QUEUE_SIZE,
  DEFAULT_PROCESS_METRICS_INTERVAL_MS,
  DEFAULT_REPORT_INTERVAL_MS,
  DEFAULT_SLOW_REQUEST_THRESHOLD_MS,
  ERROR_CATEGORY,
  PERFORMANCE_CATEGORY,
} from '../constants.ts'
import { describeNodeError, normalizeRoute } from '../error.ts'
import { NodeEventQueue } from '../event-queue.ts'
import type {
  BackendTrackEvent,
  NodeErrorHandler,
  NodeEventContext,
  NodeMonitorOptions,
  NodeRequestHandler,
  NodeRequestLike,
  NodeResponseLike,
  ResolvedNodeMonitorOptions,
} from '../types.ts'

/** 归一化配置：只对必填项做透传，其余填充默认值。 */
function resolveOptions(options: NodeMonitorOptions): ResolvedNodeMonitorOptions {
  return {
    ...options,
    enabled: options.enabled ?? true,
    appId: options.appId ?? '',
    batchSize: options.batchSize ?? DEFAULT_BATCH_SIZE,
    reportIntervalMs: options.reportIntervalMs ?? DEFAULT_REPORT_INTERVAL_MS,
    maxQueueSize: options.maxQueueSize ?? DEFAULT_MAX_QUEUE_SIZE,
    slowRequestThresholdMs: options.slowRequestThresholdMs ?? DEFAULT_SLOW_REQUEST_THRESHOLD_MS,
    captureProcessMetrics: options.captureProcessMetrics ?? true,
    processMetricsIntervalMs:
      options.processMetricsIntervalMs ?? DEFAULT_PROCESS_METRICS_INTERVAL_MS,
  }
}

/**
 * 后端监控 SDK：嵌入业务 Node 服务，采集服务端错误、接口耗时与进程指标，
 * 统一标记 `source: 'backend'` 后上报 monitor-api。
 */
export class NodeMonitor {
  private readonly options: ResolvedNodeMonitorOptions
  private readonly eventContext: NodeEventContext
  private readonly queue: NodeEventQueue
  private readonly processErrorHandler: (error: unknown) => void
  private readonly rejectionHandler: (reason: unknown) => void
  private metricsTimer: ReturnType<typeof setInterval> | undefined
  private running = false

  constructor(options: NodeMonitorOptions) {
    this.options = resolveOptions(options)
    this.eventContext = {
      appName: this.options.appName,
      appId: this.options.appId,
      environment: this.options.environment,
      source: BACKEND_SOURCE,
      ...(this.options.release ? { release: this.options.release } : {}),
    }
    this.queue = new NodeEventQueue({
      baseUrl: this.options.baseUrl,
      batchSize: this.options.batchSize,
      maxQueueSize: this.options.maxQueueSize,
      reportIntervalMs: this.options.reportIntervalMs,
      fetch: this.options.fetch ?? fetch,
    })
    this.processErrorHandler = (error: unknown) => {
      this.captureError(error)
    }
    this.rejectionHandler = (reason: unknown) => {
      this.captureError(reason)
    }
  }

  start(): void {
    if (this.running || !this.options.enabled) return
    this.running = true
    this.queue.start()
    process.on('uncaughtException', this.processErrorHandler)
    process.on('unhandledRejection', this.rejectionHandler)
    if (this.options.captureProcessMetrics) {
      this.metricsTimer = setInterval(
        () => this.captureProcessMetrics(),
        this.options.processMetricsIntervalMs,
      )
      this.metricsTimer.unref()
    }
  }

  async stop(): Promise<void> {
    if (!this.running) return
    this.running = false
    if (this.metricsTimer) clearInterval(this.metricsTimer)
    this.metricsTimer = undefined
    process.off('uncaughtException', this.processErrorHandler)
    process.off('unhandledRejection', this.rejectionHandler)
    this.queue.stop()
    await this.queue.flush()
  }

  /** 手工上报错误，供业务侧 catch 分支补充上下文。 */
  captureError(error: unknown, route?: string): void {
    if (!this.options.enabled) return
    this.enqueue({
      category: ERROR_CATEGORY,
      error: describeNodeError(error),
      ...(route ? { page: { name: route, path: route } } : {}),
    })
  }

  /** Express 普通中间件：记录接口耗时与状态码，慢请求额外上报性能事件。 */
  requestMiddleware(): NodeRequestHandler {
    return (request, response, next) => {
      const startedAt = Date.now()
      const route = normalizeRoute(request)
      response.once('finish', () => {
        const durationMs = Date.now() - startedAt
        const statusCode = response.statusCode
        this.enqueue({
          category: API_CATEGORY,
          method: (request.method ?? 'GET').toUpperCase().slice(0, 12),
          statusCode,
          success: statusCode < 400,
          durationMs,
          ...(route ? { page: { name: route, path: route } } : {}),
        })
        if (durationMs >= this.options.slowRequestThresholdMs) {
          this.enqueue({
            category: PERFORMANCE_CATEGORY,
            metric: { name: 'slow-request', value: durationMs, unit: 'ms' },
            durationMs,
            ...(route ? { page: { name: route, path: route } } : {}),
          })
        }
      })
      next()
    }
  }

  /** Express 错误中间件：捕获下游异常并透传给原有错误处理链。 */
  errorMiddleware(): NodeErrorHandler {
    return (error, request, _response, next) => {
      this.captureError(error, normalizeRoute(request))
      next(error)
    }
  }

  private enqueue(input: BackendTrackEvent): void {
    this.queue.push({
      id: randomUUID(),
      category: input.category,
      source: BACKEND_SOURCE,
      app: this.eventContext.appName,
      ...(this.eventContext.appId ? { appId: this.eventContext.appId } : {}),
      environment: this.eventContext.environment,
      ...(this.eventContext.release ? { release: this.eventContext.release } : {}),
      timestamp: new Date().toISOString(),
      ...(input.page ? { page: input.page } : {}),
      ...(input.error ? { error: input.error } : {}),
      ...(input.metric ? { metric: input.metric } : {}),
      ...(input.method ? { method: input.method } : {}),
      ...(input.statusCode === undefined ? {} : { statusCode: input.statusCode }),
      ...(input.success === undefined ? {} : { success: input.success }),
      ...(input.durationMs === undefined ? {} : { durationMs: input.durationMs }),
    })
  }

  /** 进程指标：内存常驻集与 CPU 耗时，作为 performance 事件上报。 */
  private captureProcessMetrics(): void {
    const memory = process.memoryUsage()
    this.enqueue({
      category: PERFORMANCE_CATEGORY,
      metric: { name: 'memory-rss', value: memory.rss, unit: 'bytes' },
    })
    const cpu = process.cpuUsage()
    this.enqueue({
      category: PERFORMANCE_CATEGORY,
      metric: { name: 'cpu-user', value: Math.round(cpu.user / 1000), unit: 'ms' },
    })
  }
}

export type { NodeRequestLike, NodeResponseLike }
