import { EVENTS_API_PATH } from '../constants.js'
import type { MonitorEvent } from '../types/event.js'

export interface EventQueueOptions {
  baseUrl: string
  batchSize: number
  maxQueueSize: number
  sampleRate: number
  fetch?: typeof fetch | undefined
}

/** 有界事件队列：采样、批量、失败回填与丢弃最旧。 */
export class EventQueue {
  private readonly events: MonitorEvent[] = []
  private readonly endpoint: string
  private readonly fetcher: typeof fetch | undefined
  private dropped = 0
  private task: Promise<void> | undefined

  constructor(private readonly options: EventQueueOptions) {
    this.endpoint = `${options.baseUrl.replace(/\/+$/, '')}${EVENTS_API_PATH}`
    this.fetcher =
      options.fetch ??
      (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined)
  }

  get size(): number {
    return this.events.length
  }

  get droppedCount(): number {
    return this.dropped
  }

  push(event: MonitorEvent): void {
    if (this.options.sampleRate < 1 && Math.random() >= this.options.sampleRate) return
    if (this.events.length >= this.options.maxQueueSize) {
      this.events.shift()
      this.dropped += 1
    }
    this.events.push(event)
    if (this.events.length >= this.options.batchSize) void this.flush()
  }

  flush(): Promise<void> {
    if (this.task) {
      return this.task.then(() => (this.events.length > 0 ? this.flush() : undefined))
    }
    const fetcher = this.fetcher
    if (this.events.length === 0 || !fetcher) return Promise.resolve()
    const batchCount = Math.ceil(this.events.length / this.options.batchSize)
    const task = this.flushBatches(batchCount, fetcher)
      .catch(() => false)
      .then((succeeded) => {
        this.task = undefined
        if (succeeded && this.events.length >= this.options.batchSize) void this.flush()
      })
    this.task = task
    return task
  }

  private async flushBatches(batchCount: number, fetcher: typeof fetch): Promise<boolean> {
    for (let index = 0; index < batchCount && this.events.length > 0; index += 1) {
      const batch = this.events.splice(0, this.options.batchSize)
      try {
        const response = await fetcher(this.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'omit',
          keepalive: true,
          body: JSON.stringify({ events: batch }),
        })
        if (!response.ok) throw new Error('Monitor transport rejected the batch')
      } catch {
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
