import type { MonitorEvent } from '@3d-studio/shared'
import { postEvents } from './transport.ts'
import type { NodeEventQueueOptions } from './types.ts'

/**
 * 后端事件队列：定时批量上报，失败时把本批事件回填到队首。
 * 队列上限用满后丢弃最旧事件，保证内存占用可预期。
 */
export class NodeEventQueue {
  private events: MonitorEvent[] = []
  private timer: ReturnType<typeof setInterval> | undefined
  private flushing = false

  constructor(private readonly options: NodeEventQueueOptions) {}

  get size(): number {
    return this.events.length
  }

  start(): void {
    if (this.timer) return
    this.timer = setInterval(() => void this.flush(), this.options.reportIntervalMs)
    this.timer.unref()
  }

  stop(): void {
    if (this.timer) clearInterval(this.timer)
    this.timer = undefined
  }

  push(event: MonitorEvent): void {
    if (this.events.length >= this.options.maxQueueSize) this.events.shift()
    this.events.push(event)
    if (this.events.length >= this.options.batchSize) void this.flush()
  }

  async flush(): Promise<void> {
    if (this.flushing || this.events.length === 0) return
    this.flushing = true
    const batch = this.events.splice(0, this.options.batchSize)
    try {
      const delivered = await postEvents(this.options.fetch, this.options.baseUrl, batch)
      if (!delivered) this.events.unshift(...batch)
    } finally {
      this.flushing = false
    }
  }
}
