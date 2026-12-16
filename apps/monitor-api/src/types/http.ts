import type { Express, Request } from 'express'
import type { MonitorConfig } from '@/types/config'
import type { LogFields, LogSeverity } from '@/types/storage'
import type { MonitorStorage } from '@/storage'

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

/** 应用装配结果：Express 实例与存储句柄。 */
export interface MonitorApp {
  app: Express
  storage: MonitorStorage
}

/** 访问日志中间件参数。 */
export interface AccessLogOptions {
  requestIds: RequestIdStore
  record: LogRecorder
}

/** 错误处理中间件参数。 */
export interface ErrorHandlerOptions {
  requestIds: RequestIdStore
  record: LogRecorder
}

/** 固定窗口限流参数。 */
export interface RateLimitOptions {
  windowMs: number
  maxRequests: number
  requestIds: RequestIdStore
}

/** 事件路由参数：上报与查询共用同一份限额配置。 */
export interface EventRouterOptions {
  storage: MonitorStorage
  queryToken: string
  requestIds: RequestIdStore
  rateWindowMs: number
  rateMaxRequests: number
  maxRequestBytes: number
}
