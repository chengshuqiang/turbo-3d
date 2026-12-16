import type pino from 'pino'
import type { Logger } from 'pino'
import type { LogLevel, LogSeverity } from '@/types/config'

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

/** pino 日志目标句柄类型，供轮转时复用。 */
export type PinoDestination = ReturnType<typeof pino.destination>

/** 单个日志文件在内存中的句柄状态。 */
export interface LogEntry {
  bytes: number
  index: number
  logger: Logger
  destination: PinoDestination
}
