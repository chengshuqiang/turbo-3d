import type { Request } from 'express'
import type { MonitorConfig } from './config.js'
import type { LogFields, LogSeverity } from './storage.js'

/** createApp 需要的配置子集。 */
export type AppOptions = Pick<
  MonitorConfig,
  | 'queryToken'
  | 'rateWindowMs'
  | 'rateMaxRequests'
  | 'dataDir'
  | 'logDir'
  | 'dataRetentionDays'
  | 'logRetentionDays'
  | 'logLevel'
  | 'maxLogFileBytes'
  | 'maxRequestBytes'
  | 'maxDailyDataBytes'
  | 'corsOrigins'
>

export interface RateWindow {
  startedAt: number
  requests: number
}

export interface ErrorBody {
  error: {
    code: string
    message: string
    requestId?: string
  }
}

/** 请求 ID 存储：避免把内部信息挂到 Express Request 上。 */
export interface RequestIdStore {
  set(request: Request, requestId: string): void
  get(request: Request): string
}

export type LogRecorder = (type: string, level: LogSeverity, fields: LogFields) => void
