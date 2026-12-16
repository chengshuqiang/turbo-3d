import { Router } from 'express'
import { AUTH_ROUTE, HEALTH_ROUTE, PROJECTS_ROUTE } from '../common/constant.ts'
import { createAuthRouter } from '../modules/auth/routes/auth-route.ts'
import { createProjectRouter } from '../modules/projects/routes/project-route.ts'
import { createHealthRouter } from './health-route.ts'
import { API_OPENAPI_DOCUMENT } from '../openapi.ts'
import type { ApiRouterDeps } from '../types/index.ts'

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
