import { Router } from 'express'
import { requireAuthenticatedUser } from '../../../middleware/require-authenticated-user.js'
import { createProjectAssetRouter } from './project-asset-route.js'
import { createGenerationTaskRouter } from './generation-task-route.js'
import type { ProjectRouterDeps } from '../types.js'

/** HTTP 路由只负责把资源路径映射到 Controller。 */
export function createProjectRouter({
  controller,
  assetController,
  generationTaskController,
}: ProjectRouterDeps): Router {
  const router = Router()

  router.use(requireAuthenticatedUser)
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
