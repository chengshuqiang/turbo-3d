import { Router } from 'express'
import type { RequestHandler } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import { AUTH_ROUTE, HEALTH_ROUTE, PROJECTS_ROUTE } from '../common/constant.js'
import { createAuthRouter } from '../modules/auth/routes/auth-route.js'
import type { AuthController } from '../modules/auth/controllers/auth-controller.js'
import type { ProjectController } from '../modules/projects/controllers/project-controller.js'
import { createProjectRouter } from '../modules/projects/routes/project-route.js'
import { createHealthRouter } from './health-route.js'

interface ApiRouterDeps {
  db: DatabaseSync
  authController: AuthController
  authRateLimiter: RequestHandler
  projectController: ProjectController
}

/** 汇总 `/api/v1` 下的所有子路由。新增资源时在此挂载，保持前缀统一。 */
export function createApiRouter({
  db,
  authController,
  authRateLimiter,
  projectController,
}: ApiRouterDeps): Router {
  const router = Router()
  router.use(HEALTH_ROUTE, createHealthRouter(db))
  router.use(
    AUTH_ROUTE,
    createAuthRouter({ controller: authController, rateLimiter: authRateLimiter }),
  )
  router.use(PROJECTS_ROUTE, createProjectRouter({ controller: projectController }))
  return router
}
