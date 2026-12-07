import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { afterEach, describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config/app-config.js'
import { migrateLegacySqliteData } from '../src/db/legacy-sqlite-migration.js'
import { JsonSessionStore } from '../src/modules/auth/repositories/json-session-store.js'
import { UserRepository } from '../src/modules/auth/repositories/user-repository.js'
import { ProjectRepository } from '../src/modules/projects/repositories/project-repository.js'

describe('SQLite 到 JSON 的本地数据迁移', () => {
  let dataDir: string | undefined

  afterEach(() => {
    if (dataDir) {
      fs.rmSync(dataDir, { recursive: true, force: true })
      dataDir = undefined
    }
  })

  it('迁移用户、会话和场景，归档旧数据库并保留首用户认领语义', () => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), '3d-studio-json-migration-test-'))
    const config = loadConfig({
      DATA_DIR: dataDir,
      NODE_ENV: 'test',
      LOG_TO_FILE: 'false',
    })
    const legacyUserId = randomUUID()
    const legacyProjectId = randomUUID()
    const legacySessionId = `legacy-${randomUUID()}`
    const createdAt = new Date().toISOString()
    const legacyDb = new DatabaseSync(config.legacyDbFilePath)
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
      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL COLLATE NOCASE UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE sessions (
        sid TEXT PRIMARY KEY,
        sess TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      PRAGMA user_version = 2;
    `)
    legacyDb
      .prepare('INSERT INTO users (id, email, password_hash, created_at) VALUES (?, ?, ?, ?)')
      .run(legacyUserId, 'legacy@example.test', '$2b$12$legacy-hash', createdAt)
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
        null,
      )
    legacyDb.prepare('INSERT INTO sessions (sid, sess, expires_at) VALUES (?, ?, ?)').run(
      legacySessionId,
      JSON.stringify({
        cookie: { httpOnly: true, sameSite: 'lax', path: '/' },
        userId: legacyUserId,
        csrfToken: 'test-only-csrf-token',
      }),
      Date.now() + 60_000,
    )
    legacyDb.close()

    const users = new UserRepository(config.usersFilePath)
    const sessions = new JsonSessionStore(config.sessionsFilePath)
    const projects = new ProjectRepository(config.projectsDir, users)
    migrateLegacySqliteData(config, { users, sessions, projects })

    expect(fs.existsSync(config.legacyDbFilePath)).toBe(false)
    expect(fs.existsSync(path.join(dataDir, 'legacy-sqlite-backup', '3d-studio.db.backup'))).toBe(
      true,
    )
    expect(users.findByEmail('LEGACY@example.test')).toMatchObject({
      id: legacyUserId,
      password_hash: '$2b$12$legacy-hash',
    })

    const projectList = projects.list(legacyUserId, { limit: 20, offset: 0 })
    expect(projectList.items).toEqual([
      expect.objectContaining({ id: legacyProjectId, name: 'Legacy scene' }),
    ])

    const sessionFile = JSON.parse(fs.readFileSync(config.sessionsFilePath, 'utf8')) as {
      sessions: Array<{ id: string; data: { userId: string } }>
    }
    expect(sessionFile.sessions).toContainEqual(
      expect.objectContaining({
        id: legacySessionId,
        data: expect.objectContaining({ userId: legacyUserId }),
      }),
    )
  })

  it('迁移失败时保留旧数据库供修复后重试', () => {
    dataDir = fs.mkdtempSync(path.join(os.tmpdir(), '3d-studio-json-migration-failure-test-'))
    const config = loadConfig({
      DATA_DIR: dataDir,
      NODE_ENV: 'test',
      LOG_TO_FILE: 'false',
    })
    const legacyDb = new DatabaseSync(config.legacyDbFilePath)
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
      CREATE TABLE users (
        id TEXT PRIMARY KEY,
        email TEXT NOT NULL COLLATE NOCASE UNIQUE,
        password_hash TEXT NOT NULL,
        created_at TEXT NOT NULL
      );
      CREATE TABLE sessions (
        sid TEXT PRIMARY KEY,
        sess TEXT NOT NULL,
        expires_at INTEGER NOT NULL
      );
      PRAGMA user_version = 2;
    `)
    legacyDb
      .prepare('INSERT INTO sessions (sid, sess, expires_at) VALUES (?, ?, ?)')
      .run('invalid-session', '{invalid-json', Date.now() + 60_000)
    legacyDb.close()

    const users = new UserRepository(config.usersFilePath)
    const sessions = new JsonSessionStore(config.sessionsFilePath)
    const projects = new ProjectRepository(config.projectsDir, users)

    expect(() => migrateLegacySqliteData(config, { users, sessions, projects })).toThrow(
      '旧 SQLite 会话无法解析',
    )
    expect(fs.existsSync(config.legacyDbFilePath)).toBe(true)
    expect(fs.existsSync(path.join(dataDir, 'legacy-sqlite-backup'))).toBe(false)
  })
})
