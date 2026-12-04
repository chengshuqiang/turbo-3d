import { Router } from 'express'
import type { Logger } from 'pino'
import { ProjectController } from '../controllers/project-controller.js'
import type { ProjectRepository } from '../repositories/project-repository.js'
import { ProjectService } from '../services/project-service.js'

interface ProjectRouterDeps {
  repository: ProjectRepository
  logger: Logger
}

/** HTTP 路由只负责把资源路径映射到 Controller。 */
export function createProjectRouter({ repository, logger }: ProjectRouterDeps): Router {
  const router = Router()
  const controller = new ProjectController({
    service: new ProjectService(repository),
    logger,
  })

  router.get('/', controller.list)
  router.post('/', controller.create)
  router.get('/:id', controller.findById)
  router.put('/:id', controller.update)
  router.delete('/:id', controller.remove)

  return router
}
