/** 认证模块内部类型：控制器/路由依赖与旧数据迁移记录。 */

import type { Logger } from 'pino'
import type { RequestHandler } from 'express'
import type { AuthService } from '@/modules/auth/services/auth-service'
import type { AuthController } from '@/modules/auth/controllers/auth-controller'

/** AuthController 的构造依赖。 */
export interface AuthControllerDependencies {
  service: AuthService
  secureCookies: boolean
  securityLogger: Logger
}

/** 认证路由的装配依赖：仅控制器与限流中间件。 */
export interface AuthRouterDependencies {
  controller: AuthController
  rateLimiter: RequestHandler
}

/** 旧 SQLite 用户表记录。 */
export interface LegacyUserRecord {
  id: string
  email: string
  password_hash: string
  created_at: string
}

/** 旧 SQLite 会话表记录。 */
export interface LegacySessionRecord {
  sid: string
  sess: string
  expires_at: number
}
