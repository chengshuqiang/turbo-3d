import type { LevelWithSilent } from 'pino'
import type { Logger } from 'pino'
import type { RequestHandler } from 'express'
import type { ProjectSummary } from '@3d-studio/shared'
import type { AuthController } from '../modules/auth/controllers/auth-controller.ts'
import type { JsonSessionStore } from '../modules/auth/repositories/json-session-store.ts'
import type { GenerationTaskController } from '../modules/projects/controllers/generation-task-controller.ts'
import type { ProjectAssetController } from '../modules/projects/controllers/project-asset-controller.ts'
import type { ProjectController } from '../modules/projects/controllers/project-controller.ts'

/** 运行时环境类型，用于决定日志输出形态。 */
export type NodeEnv = 'development' | 'production' | 'test'

/** 解析后的应用配置，服务启动后只读。 */
export interface AppConfig {
  nodeEnv: NodeEnv
  port: number
  host: string
  corsOrigins: string[]
  dataDir: string
  projectsDir: string
  assetsDir: string
  usersFilePath: string
  sessionsFilePath: string
  legacyDbFilePath: string
  logDir: string
  logLevel: LevelWithSilent
  logToFile: boolean
  logMaxFileBytes: number
  logRetentionDays: number
  requestBodyLimit: string
  requestTimeoutMs: number
  trustProxyHops: number
  sessionSecret: string
  sessionMaxAgeMs: number
}

/** 分页查询参数。 */
export interface ProjectListQuery {
  limit: number
  offset: number
}

/** 仓库层的列表结果。 */
export interface ProjectListResult {
  items: ProjectSummary[]
  total: number
}

/** 应用装配依赖：与进程启动解耦，测试可直接注入替身。 */
export interface AppDependencies {
  config: AppConfig
  logger: Logger
  storageHealth: () => boolean
  authController: AuthController
  authRateLimiter: RequestHandler
  projectController: ProjectController
  projectAssetController: ProjectAssetController
  generationTaskController: GenerationTaskController
  sessionStore: JsonSessionStore
}

/** `/api/v1` 路由汇总的装配依赖。 */
export interface ApiRouterDeps {
  storageHealth: () => boolean
  authController: AuthController
  authRateLimiter: RequestHandler
  projectController: ProjectController
  projectAssetController: ProjectAssetController
  generationTaskController: GenerationTaskController
}
