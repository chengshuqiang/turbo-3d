import type { LogLevel, LogSeverity } from './config.js'

export interface StorageOptions {
  dataDir: string
  logDir: string
  dataRetentionDays: number
  logRetentionDays: number
  logLevel: LogLevel
  maxLogFileBytes: number
  maxDailyDataBytes: number
}

/** 结构化日志字段，禁止放入请求体、令牌与 Cookie。 */
export interface LogFields {
  requestId?: string
  method?: string
  route?: string
  statusCode?: number
  durationMs?: number
  count?: number
  message?: string
}

export type { LogSeverity }
