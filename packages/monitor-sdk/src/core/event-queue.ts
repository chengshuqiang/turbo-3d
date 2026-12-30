import { EVENTS_API_PATH, SAMPLE_EXEMPT_CATEGORIES } from '../constants.ts'
import type { MonitorEvent } from '../types/event.ts'
import type { EventQueueOptions } from '../types/runtime.ts'

/**
 * 有界事件队列：采样、批量、失败回填与丢弃最旧。
 *
 * 上报时机由调用方决定：`push(event, true)` 用于 PV、错误与自定义行为（触发即发），
 * `push(event, false)` 用于接口数据等按批量阈值发送的事件。
 */
export class EventQueue {
  private readonly events: MonitorEvent[] = []
  private readonly endpoint: string
  private dropped = 0
  private task: Promise<void> | undefined

  constructor(private readonly options: EventQueueOptions) {
    this.endpoint = `${options.baseUrl.replace(/\/+$/, '')}${EVENTS_API_PATH}`
  }

  get size(): number {
    return this.events.length
  }

  get droppedCount(): number {
    return this.dropped
  }

  push(event: MonitorEvent, immediate = false): void {
    if (!this.shouldSample(event)) return
    if (this.events.length >= this.options.maxQueueSize) {
      this.events.shift()
      this.dropped += 1
    }
    this.events.push(event)
    if (immediate || this.events.length >= this.options.batchSize) void this.flush()
  }

  /** 采样：错误类事件全量保留，其余按采样率随机丢弃。 */
  private shouldSample(event: MonitorEvent): boolean {
    if (this.options.sampleRate >= 1) return true
    if (SAMPLE_EXEMPT_CATEGORIES.includes(event.category)) return true
    return Math.random() < this.options.sampleRate
  }

  flush(): Promise<void> {
    if (this.task) {
      return this.task.then(() => (this.events.length > 0 ? this.flush() : undefined))
    }
    if (this.events.length === 0) return Promise.resolve()
    const task = this.flushBatches()
      .catch(() => false)
      .then((succeeded) => {
        this.task = undefined
        if (succeeded && this.events.length >= this.options.batchSize) void this.flush()
      })
    this.task = task
    return task
  }

  private async flushBatches(): Promise<boolean> {
    while (this.events.length > 0) {
      const batch = this.events.splice(0, this.options.batchSize)
      const succeeded = await this.options.transport.send(
        this.endpoint,
        JSON.stringify({ events: batch }),
      )
      if (!succeeded) {
        this.restore(batch)
        return false
      }
    }
    return true
  }

  private restore(batch: MonitorEvent[]): void {
    const available = Math.max(0, this.options.maxQueueSize - this.events.length)
    const restored = available > 0 ? batch.slice(-available) : []
    if (restored.length < batch.length) this.dropped += batch.length - restored.length
    this.events.unshift(...restored)
  }
}
