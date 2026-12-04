import { Router } from 'express'
import type { Logger } from 'pino'
import type { DatabaseSync } from 'node:sqlite'
import { HEALTH_ROUTE, PROJECTS_ROUTE } from '../common/constant.js'
import type { ProjectRepository } from '../repositories/project-repository.js'
import { createHealthRouter } from './health-route.js'
import { createProjectRouter } from './project-route.js'

interface ApiRouterDeps {
  db: DatabaseSync
  repository: ProjectRepository
  logger: Logger
}

/** 汇总 `/api/v1` 下的所有子路由。新增资源时在此挂载，保持前缀统一。 */
export function createApiRouter({ db, repository, logger }: ApiRouterDeps): Router {
  const router = Router()
  router.use(HEALTH_ROUTE, createHealthRouter(db))
  router.use(PROJECTS_ROUTE, createProjectRouter({ repository, logger }))
  return router
}
