import { Router } from 'express'
import { createProjectAssetRouter } from '@/modules/projects/routes/project-asset-route'
import { createGenerationTaskRouter } from '@/modules/projects/routes/generation-task-route'
import type { ProjectRouterDeps } from '@/modules/projects/types'

/** HTTP 路由只负责把资源路径映射到 Controller。 */
export function createProjectRouter({
  requireAccessToken,
  controller,
  assetController,
  generationTaskController,
}: ProjectRouterDeps): Router {
  const router = Router()

  router.use(requireAccessToken)
  router.get('/', controller.list)
  router.post('/', controller.create)
  router.use('/:id/assets', createProjectAssetRouter({ controller: assetController }))
  router.use('/:id/generations', createGenerationTaskRouter(generationTaskController))
  router.post('/:id/duplicate', controller.duplicate)
  router.get('/:id', controller.findById)
  router.put('/:id', controller.update)
  router.delete('/:id', controller.remove)

  return router
}
