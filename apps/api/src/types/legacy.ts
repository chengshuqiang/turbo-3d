/** 旧 SQLite 数据一次性迁移使用的类型。 */

import type { JsonSessionStore } from '../modules/auth/repositories/json-session-store.ts'
import type { ProjectRepository } from '../modules/projects/repositories/project-repository.ts'
import type { UserRepository } from '../modules/auth/repositories/user-repository.ts'

/** `sqlite_master` 查询结果中只关心表名。 */
export interface LegacyDatabaseTable {
  name: string
}

/** 迁移目标仓储：三个 JSON 存储全部写入成功后才归档旧库。 */
export interface LegacyMigrationTargets {
  users: UserRepository
  sessions: JsonSessionStore
  projects: ProjectRepository
}
