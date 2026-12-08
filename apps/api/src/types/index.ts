import type { LevelWithSilent } from 'pino'
import type { ProjectSummary } from '@3d-studio/shared'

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
