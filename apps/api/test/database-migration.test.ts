import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config/app-config.js'
import { openDatabase } from '../src/db/database.js'
import { UserRepository } from '../src/modules/auth/repositories/user-repository.js'

describe('database schema migrations', () => {
  let dataDir: string | undefined

  afterEach(() => {
    if (dataDir) {
      fs.rmSync(dataDir, { recursive: true, force: true })
      dataDir = undefined
    }
  })

  it('preserves existing projects and assigns legacy projects to the first user', () => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), '3d-studio-migration-test-'))
    const config = loadConfig({
      DATA_DIR: dataDir,
      NODE_ENV: 'test',
      LOG_TO_FILE: 'false',
    })
    const legacyProjectId = randomUUID()
    const createdAt = new Date().toISOString()
    const legacyDb = new DatabaseSync(config.dbFilePath)
    legacyDb.exec(`
      CREATE TABLE projects (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        data TEXT NOT NULL,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );
      CREATE INDEX idx_projects_updated_at ON projects (updated_at DESC);
      PRAGMA user_version = 1;
    `)
    legacyDb
      .prepare(
        'INSERT INTO projects (id, name, description, data, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
      )
      .run(
        legacyProjectId,
        'Legacy scene',
        '',
        JSON.stringify({ version: 1, objects: [], camera: null }),
        createdAt,
        createdAt,
      )
    legacyDb.close()

    const migratedDb = openDatabase(config)
    try {
      const version = migratedDb.prepare('PRAGMA user_version').get() as {
        user_version: number
      }
      expect(version.user_version).toBe(2)
      const user = new UserRepository(migratedDb).create(
        'first-user@example.test',
        'test-only-password-hash',
      )
      const project = migratedDb
        .prepare('SELECT id, name, user_id FROM projects WHERE id = ?')
        .get(legacyProjectId) as { id: string; name: string; user_id: string }

      expect(project).toEqual({
        id: legacyProjectId,
        name: 'Legacy scene',
        user_id: user.id,
      })
    } finally {
      migratedDb.close()
    }
  })
})
