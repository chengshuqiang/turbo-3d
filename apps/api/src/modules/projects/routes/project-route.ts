import { Router } from 'express'
import type { ProjectController } from '../controllers/project-controller.js'
import { requireAuthenticatedUser } from '../../../middleware/require-authenticated-user.js'

interface ProjectRouterDeps {
  controller: ProjectController
}

/** HTTP 路由只负责把资源路径映射到 Controller。 */
export function createProjectRouter({ controller }: ProjectRouterDeps): Router {
  const router = Router()

  router.use(requireAuthenticatedUser)
  router.get('/', controller.list)
  router.post('/', controller.create)
  router.get('/:id', controller.findById)
  router.put('/:id', controller.update)
  router.delete('/:id', controller.remove)

  return router
}
