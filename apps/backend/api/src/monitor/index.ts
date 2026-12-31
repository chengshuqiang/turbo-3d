import process from 'node:process'
import { NodeMonitor } from '@3d-studio/monitor-node'
import {
  DEFAULT_MONITOR_APP_ID,
  DEFAULT_MONITOR_APP_NAME,
  DEFAULT_SLOW_REQUEST_THRESHOLD_MS,
  MONITOR_APP_ID_ENV,
  MONITOR_APP_NAME_ENV,
  MONITOR_BASE_URL_ENV,
  MONITOR_ENABLED_ENV,
  MONITOR_ENVIRONMENT_ENV,
  MONITOR_RELEASE_ENV,
  MONITOR_SLOW_REQUEST_MS_ENV,
  TRUTHY_VALUES,
} from '@/monitor/constant'
import type { BackendMonitorConfig } from '@/monitor/types'

function readString(key: string): string | undefined {
  const raw = process.env[key]
  if (typeof raw !== 'string' || raw.trim() === '') return undefined
  return raw.trim()
}

function readThreshold(): number {
  const raw = readString(MONITOR_SLOW_REQUEST_MS_ENV)
  if (!raw) return DEFAULT_SLOW_REQUEST_THRESHOLD_MS
  const parsed = Number(raw)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_SLOW_REQUEST_THRESHOLD_MS
}

/** 读取监控配置：缺少 monitor-api 地址时视为未配置，不启用 SDK。 */
export function loadBackendMonitorConfig(fallbackEnvironment: string): BackendMonitorConfig {
  const enabled = TRUTHY_VALUES.has((readString(MONITOR_ENABLED_ENV) ?? '').toLowerCase())
  return {
    enabled,
    baseUrl: readString(MONITOR_BASE_URL_ENV),
    appName: readString(MONITOR_APP_NAME_ENV) ?? DEFAULT_MONITOR_APP_NAME,
    appId: readString(MONITOR_APP_ID_ENV) ?? DEFAULT_MONITOR_APP_ID,
    environment: readString(MONITOR_ENVIRONMENT_ENV) ?? fallbackEnvironment,
    release: readString(MONITOR_RELEASE_ENV),
    slowRequestThresholdMs: readThreshold(),
  }
}

/**
 * 创建并启动后端监控 SDK。
 * 未开启或缺少 `MONITOR_API_BASE_URL` 时返回 undefined，业务按无监控路径运行。
 */
export function createBackendMonitor(config: BackendMonitorConfig): NodeMonitor | undefined {
  if (!config.enabled || !config.baseUrl) return undefined
  const monitor = new NodeMonitor({
    baseUrl: config.baseUrl,
    appName: config.appName,
    appId: config.appId,
    environment: config.environment,
    release: config.release,
    slowRequestThresholdMs: config.slowRequestThresholdMs,
  })
  monitor.start()
  return monitor
}
