import { Router } from 'express'
import { requireAuthenticatedUser } from '../../../middleware/require-authenticated-user.ts'
import type { AuthRouterDependencies } from '../types.ts'

/** 仅声明认证端点与限流顺序，不包含持久化或业务逻辑。 */
export function createAuthRouter({ controller, rateLimiter }: AuthRouterDependencies): Router {
  const router = Router()

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store')
    next()
  })
  router.get('/csrf', controller.csrf)
  router.post('/register', rateLimiter, controller.register)
  router.post('/login', rateLimiter, controller.login)
  router.post('/logout', controller.logout)
  router.get('/me', requireAuthenticatedUser, controller.me)

  return router
}
