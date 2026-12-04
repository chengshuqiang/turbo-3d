import { Router } from 'express'
import type { RequestHandler } from 'express'
import { requireAuthenticatedUser } from '../../../middleware/require-authenticated-user.js'
import type { AuthController } from '../controllers/auth-controller.js'

interface AuthRouterDependencies {
  controller: AuthController
  rateLimiter: RequestHandler
}

/** 仅声明认证端点与限流顺序，不包含数据库或业务逻辑。 */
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
