import fs from 'node:fs'
import path from 'node:path'
import { openDatabase } from '@/db/database'
import type { AppConfig } from '@/types/index'
import type { LegacyDatabaseTable, LegacyMigrationTargets } from '@/types/legacy'
import type { ProjectEntity } from '@/modules/projects/models/project-entity'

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

/**
 * 将旧 SQLite 场景数据导入 JSON 项目仓储；全部导入成功后才归档数据库。
 *
 * 旧库中的 users / sessions 表不再迁移：用户与会话现在由认证服务（apps/backend/auth）负责。
 */
export function migrateLegacySqliteData(config: AppConfig, targets: LegacyMigrationTargets): void {
  if (!fs.existsSync(config.legacyDbFilePath)) {
    return
  }

  const db = openDatabase(config)
  try {
    const projects = hasTable(db, 'projects')
      ? (db
          .prepare(
            'SELECT id, user_id, name, description, data, created_at, updated_at FROM projects',
          )
          .all() as unknown as ProjectEntity[])
      : []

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
