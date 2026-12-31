import { Router } from 'express'
import { AUTH_ROUTE } from '@/common/constant'
import { createAuthRouter } from '@/modules/auth/routes/auth-route'
import { AUTH_OPENAPI_DOCUMENT } from '@/openapi'
import type { ApiRouterDeps } from '@/types/index'

/** 汇总 `/api/v1` 下的认证路由。 */
export function createApiRouter({
  authController,
  loginRateLimiter,
  registerRateLimiter,
  requireAccessToken,
  originGuard,
}: ApiRouterDeps): Router {
  const router = Router()
  router.get('/openapi.json', (_req, res) => {
    res.json(AUTH_OPENAPI_DOCUMENT)
  })
  router.use(
    AUTH_ROUTE,
    createAuthRouter({
      controller: authController,
      loginRateLimiter,
      registerRateLimiter,
      requireAccessToken,
      originGuard,
    }),
  )
  return router
}
