/** 项目模块内部类型：控制器/路由装配依赖与仓储契约。 */

import type { Logger } from 'pino'
import type { RequestHandler } from 'express'
import type { ProjectService } from '@/modules/projects/services/project-service'
import type { ProjectAssetController } from '@/modules/projects/controllers/project-asset-controller'
import type { GenerationTaskController } from '@/modules/projects/controllers/generation-task-controller'
import type { ProjectController } from '@/modules/projects/controllers/project-controller'

/** ProjectController 的构造依赖。 */
export interface ProjectControllerDeps {
  service: ProjectService
  logger: Logger
}

/** 项目主路由的装配依赖。 */
export interface ProjectRouterDeps {
  requireAccessToken: RequestHandler
  controller: ProjectController
  assetController: ProjectAssetController
  generationTaskController: GenerationTaskController
}

/** 项目资源路由的装配依赖。 */
export interface ProjectAssetRouterDeps {
  controller: ProjectAssetController
}

/** 三视图生成 Provider 契约：未配置时必须显式返回未配置状态。 */
export interface ThreeViewGenerationProvider {
  isConfigured(): boolean
}
