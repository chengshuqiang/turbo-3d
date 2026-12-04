import fs from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { DB_BUSY_TIMEOUT_MS, DB_SCHEMA_VERSION } from '../common/constant.js'
import type { AppConfig } from '../types/index.js'

/**
 * 迁移脚本按版本号顺序执行，版本记录在 `PRAGMA user_version`。
 * 新增结构变更时追加一条 `version` 递增的记录，不要修改历史条目。
 */
const MIGRATIONS: ReadonlyArray<{ version: number; statements: readonly string[] }> = [
  {
    version: 1,
    statements: [
      `CREATE TABLE IF NOT EXISTS projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        data TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE INDEX IF NOT EXISTS idx_projects_updated_at ON projects (updated_at DESC)`,
    ],
  },
  {
    version: 2,
    statements: [
      `CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL COLLATE NOCASE UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      )`,
      'ALTER TABLE projects ADD COLUMN user_id TEXT REFERENCES users(id)',
      `CREATE INDEX idx_projects_user_updated
        ON projects (user_id, updated_at DESC, id ASC)`,
      `CREATE TABLE sessions (
        sid TEXT PRIMARY KEY,
        sess TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      )`,
      'CREATE INDEX idx_sessions_expires_at ON sessions (expires_at)',
    ],
  },
]

function readSchemaVersion(db: DatabaseSync): number {
  const row = db.prepare('PRAGMA user_version').get() as { user_version?: number } | undefined
  return typeof row?.user_version === 'number' ? row.user_version : 0
}

function applyMigrations(db: DatabaseSync): void {
  const currentVersion = readSchemaVersion(db)
  if (currentVersion > DB_SCHEMA_VERSION) {
    throw new Error(
      `数据库结构版本（${currentVersion}）高于当前程序支持的版本（${DB_SCHEMA_VERSION}），请升级服务端。`,
    )
  }

  for (const migration of MIGRATIONS) {
    if (migration.version <= currentVersion) {
      continue
    }
    db.exec('BEGIN IMMEDIATE')
    try {
      for (const statement of migration.statements) {
        db.exec(statement)
      }
      db.exec(`PRAGMA user_version = ${migration.version}`)
      db.exec('COMMIT')
    } catch (error) {
      db.exec('ROLLBACK')
      throw error
    }
  }
}

/** 打开（必要时创建）SQLite 数据库，并完成结构迁移。 */
export function openDatabase(config: AppConfig): DatabaseSync {
  fs.mkdirSync(config.dataDir, { recursive: true })
  const db = new DatabaseSync(config.dbFilePath)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA foreign_keys = ON')
  db.exec(`PRAGMA busy_timeout = ${DB_BUSY_TIMEOUT_MS}`)
  applyMigrations(db)
  return db
}

/** 健康检查用的连通性探测，不抛异常。 */
export function isDatabaseHealthy(db: DatabaseSync): boolean {
  try {
    db.prepare('SELECT 1 AS ok').get()
    return true
  } catch {
    return false
  }
}

/** 在单个事务内执行写操作；异常时回滚并原样抛出。 */
export function withTransaction<T>(db: DatabaseSync, operation: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = operation()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

/**
 * 在同一读快照内执行多条查询（例如 COUNT 与分页明细），
 * 避免并发写入导致 total 与实际列表条目不一致。
 */
export function withReadTransaction<T>(db: DatabaseSync, operation: () => T): T {
  db.exec('BEGIN DEFERRED')
  try {
    const result = operation()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
