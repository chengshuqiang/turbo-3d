/** 项目模块内部类型：控制器/路由装配依赖与仓储契约。 */

import type { Logger } from 'pino'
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

/** 默认汽车项目需要知道首个注册用户，避免仓储直接依赖用户模块实现。 */
export interface FirstUserLookup {
  findFirstUserId(): string | null
}
