import type { LevelWithSilent } from 'pino'
import type { Logger } from 'pino'
import type { RequestHandler } from 'express'
import type { NodeMonitor } from '@3d-studio/monitor-node'
import type { AuthController } from '@/modules/auth/controllers/auth-controller'

/** 运行时环境类型，用于决定日志输出形态。 */
export type NodeEnv = 'development' | 'production' | 'test'

/** JWT 签发配置；私钥仅存在于认证服务进程内。 */
export interface JwtConfig {
  issuer: string
  audiences: string[]
  kid: string
  privateKeyPem: string
  publicKeyPem: string
  accessTtlSeconds: number
  refreshTtlSeconds: number
  rotateGraceSeconds: number
}

/** Refresh Cookie 属性。 */
export interface CookieConfig {
  name: string
  domain?: string
  secure: boolean
  path: string
  maxAgeMs: number
}

/** 登录与注册限流参数。 */
export interface RateLimitConfig {
  windowMs: number
  loginMax: number
  registerMax: number
}

/** 解析后的应用配置，服务启动后只读。 */
export interface AuthConfig {
  nodeEnv: NodeEnv
  port: number
  host: string
  corsOrigins: string[]
  dataDir: string
  usersFilePath: string
  refreshSessionsFilePath: string
  logDir: string
  logLevel: LevelWithSilent
  logToFile: boolean
  logMaxFileBytes: number
  logRetentionDays: number
  requestBodyLimit: string
  requestTimeoutMs: number
  trustProxyHops: number
  jwt: JwtConfig
  cookie: CookieConfig
  rateLimit: RateLimitConfig
}

/** 应用装配依赖：与进程启动解耦，测试可直接注入替身。 */
export interface AppDependencies {
  config: AuthConfig
  logger: Logger
  storageHealth: () => boolean
  authController: AuthController
  loginRateLimiter: RequestHandler
  registerRateLimiter: RequestHandler
  requireAccessToken: RequestHandler
  originGuard: RequestHandler
  /** 后端监控 SDK：未启用时为 undefined，业务链路按无监控运行。 */
  backendMonitor?: NodeMonitor
}

/** `/api/v1` 路由汇总的装配依赖。 */
export interface ApiRouterDeps {
  authController: AuthController
  loginRateLimiter: RequestHandler
  registerRateLimiter: RequestHandler
  requireAccessToken: RequestHandler
  originGuard: RequestHandler
}
