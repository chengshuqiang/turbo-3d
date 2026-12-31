import type { Express, Request } from 'express'
import type { AccessTokenVerifier } from '@3d-studio/auth-jwt'
import type { MonitorConfig } from '@/types/config'
import type { LogFields, LogSeverity } from '@/types/storage'
import type { MonitorStorage } from '@/storage'

/** 查询鉴权参数：静态令牌与 JWT 二选一放行。 */
export interface QueryAuthOptions {
  staticToken: string | null
  /** 未配置 JWKS 时为 null，此时只接受静态令牌。 */
  accessTokenVerifier: AccessTokenVerifier | null
}

/** createApp 需要的配置子集。 */
export type AppOptions = Pick<
  MonitorConfig,
  | 'queryToken'
  | 'jwt'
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
  /** 自定义限流键；默认按客户端 IP 计数，上报侧用它实现「IP + 应用」维度。 */
  keyOf?: (request: Request) => string
}

/** 只读查询路由参数：事件查询与聚合查询共用。 */
export interface QueryRouterOptions {
  storage: MonitorStorage
  queryAuth: QueryAuthOptions
  requestIds: RequestIdStore
  rateWindowMs: number
  rateMaxRequests: number
}

/** 事件路由参数：上报与查询共用同一份限额配置。 */
export interface EventRouterOptions extends QueryRouterOptions {
  maxRequestBytes: number
}
