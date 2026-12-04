import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { Express } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import { createApp } from '../../src/app.js'
import { loadConfig } from '../../src/config.js'
import { openDatabase } from '../../src/db/database.js'
import { ProjectRepository } from '../../src/repositories/project-repository.js'
import { createSilentLogger } from '../../src/logger.js'

export interface TestContext {
  app: Express
  db: DatabaseSync
  dataDir: string
  cleanup: () => void
}

/** 每个用例使用独立的临时数据目录，避免用例之间互相污染。 */
export function createTestContext(): TestContext {
  const dataDir = path.join(os.tmpdir(), `3d-studio-test-${randomUUID()}`)
  const config = loadConfig({
    DATA_DIR: dataDir,
    NODE_ENV: 'test',
    LOG_TO_FILE: 'false',
    LOG_LEVEL: 'silent',
  })
  const db = openDatabase(config)
  const app = createApp({
    config,
    logger: createSilentLogger(),
    db,
    repository: new ProjectRepository(db),
  })

  return {
    app,
    db,
    dataDir,
    cleanup: () => {
      db.close()
      fs.rmSync(dataDir, { recursive: true, force: true })
    },
  }
}
