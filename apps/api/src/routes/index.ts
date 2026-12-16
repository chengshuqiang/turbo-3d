import { Router } from 'express'
import { AUTH_ROUTE, HEALTH_ROUTE, PROJECTS_ROUTE } from '@/common/constant'
import { createAuthRouter } from '@/modules/auth/routes/auth-route'
import { createProjectRouter } from '@/modules/projects/routes/project-route'
import { createHealthRouter } from '@/routes/health-route'
import { API_OPENAPI_DOCUMENT } from '@/openapi'
import type { ApiRouterDeps } from '@/types/index'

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
