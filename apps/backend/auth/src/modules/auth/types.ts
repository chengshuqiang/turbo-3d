/** 认证模块内部类型：控制器与路由依赖。 */

import type { RequestHandler } from 'express'
import type { Logger } from 'pino'
import type { AuthController } from '@/modules/auth/controllers/auth-controller'
import type { AuthService } from '@/modules/auth/services/auth-service'
import type { JwtService } from '@/modules/tokens/jwt-service'
import type { RefreshSessionService } from '@/modules/tokens/refresh-session-service'
import type { CookieConfig } from '@/types/index'

/** AuthController 的构造依赖。 */
export interface AuthControllerDependencies {
  service: AuthService
  sessions: RefreshSessionService
  jwt: JwtService
  cookie: CookieConfig
  securityLogger: Logger
}

/** 认证路由的装配依赖。 */
export interface AuthRouterDependencies {
  controller: AuthController
  loginRateLimiter: RequestHandler
  registerRateLimiter: RequestHandler
  requireAccessToken: RequestHandler
  originGuard: RequestHandler
}
