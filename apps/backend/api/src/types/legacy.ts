/** 旧 SQLite 数据一次性迁移使用的类型。 */

import type { ProjectRepository } from '@/modules/projects/repositories/project-repository'

/** `sqlite_master` 查询结果中只关心表名。 */
export interface LegacyDatabaseTable {
  name: string
}

/**
 * 迁移目标仓储。
 *
 * 用户与会话已迁到独立的认证服务，业务 API 只负责把旧场景导入项目仓储。
 */
export interface LegacyMigrationTargets {
  projects: ProjectRepository
}
