export type LogLevel = 'info' | 'warn' | 'error' | 'silent'

/** 可写入日志文件的级别，`silent` 仅作为阈值使用。 */
export type LogSeverity = Exclude<LogLevel, 'silent'>

/** 查询鉴权的 JWT 配置：公钥从认证服务的 JWKS 端点获取。 */
export interface MonitorJwtConfig {
  jwksUrl?: string
  issuer: string
  audience: string
}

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
  /** 静态查询令牌：供脚本与 CI 使用，可为空（此时只接受 JWT）。 */
  queryToken: string
  /** JWT 查询鉴权：未配置 JWKS 地址时只接受静态令牌。 */
  jwt: MonitorJwtConfig
  rateWindowMs: number
  rateMaxRequests: number
  maxRequestBytes: number
  maxDailyDataBytes: number
}
