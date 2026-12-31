import { Router } from 'express'
import { HEALTH_ROUTE, PROJECTS_ROUTE } from '@/common/constant'
import { createProjectRouter } from '@/modules/projects/routes/project-route'
import { createHealthRouter } from '@/routes/health-route'
import { API_OPENAPI_DOCUMENT } from '@/openapi'
import type { ApiRouterDeps } from '@/types/index'

/** 汇总 `/api/v1` 下的所有子路由。新增资源时在此挂载，保持前缀统一。 */
export function createApiRouter({
  storageHealth,
  requireAccessToken,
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
    PROJECTS_ROUTE,
    createProjectRouter({
      requireAccessToken,
      controller: projectController,
      assetController: projectAssetController,
      generationTaskController,
    }),
  )
  return router
}
