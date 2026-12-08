import { Router } from 'express'
import type { RequestHandler } from 'express'
import { AUTH_ROUTE, HEALTH_ROUTE, PROJECTS_ROUTE } from '../common/constant.js'
import { createAuthRouter } from '../modules/auth/routes/auth-route.js'
import type { AuthController } from '../modules/auth/controllers/auth-controller.js'
import type { ProjectController } from '../modules/projects/controllers/project-controller.js'
import type { ProjectAssetController } from '../modules/projects/controllers/project-asset-controller.js'
import type { GenerationTaskController } from '../modules/projects/controllers/generation-task-controller.js'
import { createProjectRouter } from '../modules/projects/routes/project-route.js'
import { createHealthRouter } from './health-route.js'
import { API_OPENAPI_DOCUMENT } from '../openapi.js'

interface ApiRouterDeps {
  storageHealth: () => boolean
  authController: AuthController
  authRateLimiter: RequestHandler
  projectController: ProjectController
  projectAssetController: ProjectAssetController
  generationTaskController: GenerationTaskController
}

/** 汇总 `/api/v1` 下的所有子路由。新增资源时在此挂载，保持前缀统一。 */
export function createApiRouter({
  storageHealth,
  authController,
  authRateLimiter,
  projectController,
  projectAssetController,
  generationTaskController,
}: ApiRouterDeps): Router {
  const router = Router()
  router.get('/openapi.json', (_req, res) => {
    res.json(API_OPENAPI_DOCUMENT)
  })
  router.use(HEALTH_ROUTE, createHealthRouter(storageHealth))
  router.use(
    AUTH_ROUTE,
    createAuthRouter({ controller: authController, rateLimiter: authRateLimiter }),
  )
  router.use(
    PROJECTS_ROUTE,
    createProjectRouter({
      controller: projectController,
      assetController: projectAssetController,
      generationTaskController,
    }),
  )
  return router
}
