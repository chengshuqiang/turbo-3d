export { BrowserMonitor } from './monitor.js'
export type {
  MonitorCategory,
  MonitorEvent,
  MonitorOptions,
  RouterAdapter,
  RouterLocationLike,
  TrackEvent,
  VueAppAdapter,
  VueErrorHandler,
} from './types.js'

import { BrowserMonitor } from './monitor.js'
import type { MonitorOptions, TrackEvent } from './types.js'

let defaultMonitor: BrowserMonitor | undefined

export function initialize(options: MonitorOptions): BrowserMonitor {
  defaultMonitor?.stop()
  defaultMonitor = new BrowserMonitor(options)
  if (options.enabled !== false) defaultMonitor.start()
  return defaultMonitor
}

export function start(): void {
  defaultMonitor?.start()
}

export function stop(): void {
  defaultMonitor?.stop()
}

export function track(event: TrackEvent): void {
  defaultMonitor?.track(event)
}

export function flush(): Promise<void> {
  return defaultMonitor?.flush() ?? Promise.resolve()
}
