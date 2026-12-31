import { Router } from 'express'
import {
  AUTH_LOGIN_ROUTE,
  AUTH_LOGOUT_ROUTE,
  AUTH_ME_ROUTE,
  AUTH_REFRESH_ROUTE,
  AUTH_REGISTER_ROUTE,
  JWKS_SEGMENT,
} from '@/common/constant'
import type { AuthRouterDependencies } from '@/modules/auth/types'

/** 仅声明认证端点与中间件顺序，不包含持久化或业务逻辑。 */
export function createAuthRouter({
  controller,
  loginRateLimiter,
  registerRateLimiter,
  requireAccessToken,
  originGuard,
}: AuthRouterDependencies): Router {
  const router = Router()

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  router.get(JWKS_SEGMENT, controller.jwks)
  router.post(AUTH_REGISTER_ROUTE, registerRateLimiter, controller.register)
  router.post(AUTH_LOGIN_ROUTE, loginRateLimiter, controller.login)
  router.post(AUTH_REFRESH_ROUTE, originGuard, controller.refresh)
  router.post(AUTH_LOGOUT_ROUTE, originGuard, controller.logout)
  router.get(AUTH_ME_ROUTE, requireAccessToken, controller.me)

  return router
}
