export type LogLevel = 'info' | 'warn' | 'error' | 'silent'

/** 可写入日志文件的级别，`silent` 仅作为阈值使用。 */
export type LogSeverity = Exclude<LogLevel, 'silent'>

export interface MonitorConfig {
  host: string
  port: number
  corsOrigins: string[]
  dataDir: string
  logDir: string
  dataRetentionDays: number
  logRetentionDays: number
  logLevel: LogLevel
  maxLogFileBytes: number
  queryToken: string
  rateWindowMs: number
  rateMaxRequests: number
  maxRequestBytes: number
  maxDailyDataBytes: number
}
