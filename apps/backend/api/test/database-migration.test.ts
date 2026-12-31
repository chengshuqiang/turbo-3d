import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { loadConfig } from '@/config/app-config'
import { migrateLegacySqliteData } from '@/db/legacy-sqlite-migration'
import { ProjectRepository } from '@/modules/projects/repositories/project-repository'

/** 建旧库中与项目相关的表结构；用户与会话已迁到认证服务，不再出现在这里。 */
function createLegacyDatabase(dbFilePath: string): void {
  const legacyDb = new DatabaseSync(dbFilePath)
  legacyDb.exec(`
    CREATE TABLE projects (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      data TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      user_id TEXT
    );
    PRAGMA user_version = 2;
  `)
  legacyDb.close()
}

describe('SQLite 到 JSON 的本地数据迁移', () => {
  let dataDir: string | undefined

  afterEach(() => {
    if (dataDir) {
      fs.rmSync(dataDir, { recursive: true, force: true })
      dataDir = undefined
    }
  })

  it('迁移场景并归档旧数据库', () => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), '3d-studio-json-migration-test-'))
    const config = loadConfig({
      DATA_DIR: dataDir,
      NODE_ENV: 'test',
      LOG_TO_FILE: 'false',
    })
    const legacyUserId = randomUUID()
    const legacyProjectId = randomUUID()
    const createdAt = new Date().toISOString()

    createLegacyDatabase(config.legacyDbFilePath)
    const legacyDb = new DatabaseSync(config.legacyDbFilePath)
    legacyDb
      .prepare(
        'INSERT INTO projects (id, name, description, data, created_at, updated_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        legacyProjectId,
        'Legacy scene',
        '',
        JSON.stringify({ version: 1, objects: [], camera: null }),
        createdAt,
        createdAt,
        legacyUserId,
      )
    legacyDb.close()

    const projects = new ProjectRepository(config.projectsDir)
    migrateLegacySqliteData(config, { projects })

    expect(fs.existsSync(config.legacyDbFilePath)).toBe(false)
    expect(fs.existsSync(path.join(dataDir, 'legacy-sqlite-backup', '3d-studio.db.backup'))).toBe(
      true,
    )

    const projectList = projects.list(legacyUserId, { limit: 20, offset: 0, scope: 'own' })
    expect(projectList.items).toEqual([
      expect.objectContaining({ id: legacyProjectId, name: 'Legacy scene' }),
    ])
  })

  it('迁移失败时保留旧数据库供修复后重试', () => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), '3d-studio-json-migration-failure-test-'))
    const config = loadConfig({
      DATA_DIR: dataDir,
      NODE_ENV: 'test',
      LOG_TO_FILE: 'false',
    })
    const createdAt = new Date().toISOString()

    createLegacyDatabase(config.legacyDbFilePath)
    const legacyDb = new DatabaseSync(config.legacyDbFilePath)
    // 非 UUID 的项目 ID 会让写入阶段抛错，用于验证失败时不归档旧库
    legacyDb
      .prepare(
        'INSERT INTO projects (id, name, description, data, created_at, updated_at, user_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
      )
      .run(
        'not-a-uuid',
        'Broken scene',
        '',
        JSON.stringify({ version: 1, objects: [], camera: null }),
        createdAt,
        createdAt,
        randomUUID(),
      )
    legacyDb.close()

    const projects = new ProjectRepository(config.projectsDir)
    expect(() => migrateLegacySqliteData(config, { projects })).toThrow('项目 ID 不合法')
    expect(fs.existsSync(config.legacyDbFilePath)).toBe(true)
    expect(fs.existsSync(path.join(dataDir, 'legacy-sqlite-backup'))).toBe(false)
  })
})
