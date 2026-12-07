import fs from 'node:fs'
import path from 'node:path'
import { openDatabase } from './database.js'
import type { AppConfig } from '../types/index.js'
import type { ProjectRepository } from '../modules/projects/repositories/project-repository.js'
import type { ProjectEntity } from '../modules/projects/models/project-entity.js'
import type {
  LegacySessionRecord,
  JsonSessionStore,
} from '../modules/auth/repositories/json-session-store.js'
import type {
  LegacyUserRecord,
  UserRepository,
} from '../modules/auth/repositories/user-repository.js'

interface LegacyDatabaseTable {
  name: string
}

interface LegacyMigrationTargets {
  users: UserRepository
  sessions: JsonSessionStore
  projects: ProjectRepository
}

function hasTable(db: ReturnType<typeof openDatabase>, name: string): boolean {
  const table = db
    .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = ?")
    .get(name) as LegacyDatabaseTable | undefined
  return Boolean(table)
}

function archiveDatabase(dbFilePath: string, dataDir: string): void {
  const backupDirectory = path.join(dataDir, 'legacy-sqlite-backup')
  fs.mkdirSync(backupDirectory, { recursive: true })

  const backupBaseName = `${path.basename(dbFilePath)}.backup`
  let suffix = 0
  let backupPath = path.join(backupDirectory, backupBaseName)
  while (fs.existsSync(backupPath)) {
    suffix += 1
    backupPath = path.join(backupDirectory, `${backupBaseName}.${suffix}`)
  }

  for (const sidecar of ['', '-wal', '-shm']) {
    const sourcePath = `${dbFilePath}${sidecar}`
    if (fs.existsSync(sourcePath)) {
      fs.renameSync(sourcePath, `${backupPath}${sidecar}`)
    }
  }
}

/** 将旧 SQLite 用户、会话和场景导入 JSON；所有导入成功后才归档数据库。 */
export function migrateLegacySqliteData(config: AppConfig, targets: LegacyMigrationTargets): void {
  if (!fs.existsSync(config.legacyDbFilePath)) {
    return
  }

  const db = openDatabase(config)
  try {
    const users = hasTable(db, 'users')
      ? (db
          .prepare('SELECT id, email, password_hash, created_at FROM users')
          .all() as unknown as LegacyUserRecord[])
      : []
    const sessions = hasTable(db, 'sessions')
      ? (db
          .prepare('SELECT sid, sess, expires_at FROM sessions')
          .all() as unknown as LegacySessionRecord[])
      : []
    const projects = hasTable(db, 'projects')
      ? (db
          .prepare(
            'SELECT id, user_id, name, description, data, created_at, updated_at FROM projects',
          )
          .all() as unknown as ProjectEntity[])
      : []

    targets.users.importLegacyUsers(users)
    targets.sessions.importLegacySessions(sessions)
    targets.projects.importLegacyProjects(projects)

    const checkpoint = db.prepare('PRAGMA wal_checkpoint(TRUNCATE)').get() as
      { busy?: number | bigint } | undefined
    if (Number(checkpoint?.busy ?? 0) > 0) {
      throw new Error('旧 SQLite 数据库仍被其他进程使用；停止旧服务后再迁移')
    }
  } finally {
    db.close()
  }

  archiveDatabase(config.legacyDbFilePath, config.dataDir)
}
