export { BrowserMonitor } from './core/browser-monitor.ts'
export { resolveMonitorOptions } from './core/resolve-options.ts'
export type {
  DeviceSignals,
  MonitorCategory,
  MonitorCustom,
  MonitorCustomValue,
  MonitorDevice,
  MonitorError,
  MonitorEvent,
  MonitorMetric,
  MonitorOptions,
  MonitorPage,
  MonitorPlugin,
  MonitorSource,
  ReactRouterAdapter,
  ReactRouterLocation,
  ResolvedMonitorOptions,
  RouterAdapter,
  RouterLocationLike,
  StorageLike,
  TrackEvent,
  VueAppAdapter,
  VueErrorHandler,
} from './types/index.ts'

import { BrowserMonitor } from './core/browser-monitor.ts'
import type { MonitorOptions, TrackEvent } from './types/index.ts'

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
