import { BrowserMonitor } from '@3d-studio/monitor-sdk'
import {
  MONITOR_APP_ID,
  MONITOR_APP_NAME,
  MONITOR_REPORT_BATCH_SIZE,
  MONITOR_REPORT_INTERVAL_MS,
} from '@/constants'

/** 大屏自身的 SDK 实例：未配置上报地址时为 undefined，错误边界调用保持空操作。 */
let selfMonitor: BrowserMonitor | undefined

/**
 * 大屏自监控：开启后大屏自身的页面、错误与性能事件同样上报 monitor-api。
 * 默认关闭，需要显式设置 `VITE_MONITOR_ENABLED=true` 与 `VITE_MONITOR_API_BASE_URL`。
 */
export function initializeSelfMonitor(): void {
  const baseUrl = import.meta.env.VITE_MONITOR_API_BASE_URL?.trim()
  if (import.meta.env.VITE_MONITOR_ENABLED !== 'true' || !baseUrl) return
  selfMonitor = new BrowserMonitor({
    baseUrl,
    appName: MONITOR_APP_NAME,
    appId: MONITOR_APP_ID,
    environment: import.meta.env.MODE,
    reportIntervalMs: MONITOR_REPORT_INTERVAL_MS,
    batchSize: MONITOR_REPORT_BATCH_SIZE,
    capturePerformance: true,
    captureErrors: true,
    captureApi: false,
  })
  selfMonitor.start()
}

/** React 错误边界接入：把渲染错误与组件栈交给 SDK 上报。 */
export function reportRenderError(error: unknown, componentStack?: string): void {
  selfMonitor?.captureReactError(error, componentStack)
}
