import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { Express } from 'express'
import request from 'supertest'
import { API_PREFIX, AUTH_CSRF_HEADER_NAME } from '@3d-studio/shared'
import { createApp } from '../../src/app.js'
import { loadConfig } from '../../src/config/app-config.js'
import { ProjectRepository } from '../../src/modules/projects/repositories/project-repository.js'
import { ProjectController } from '../../src/modules/projects/controllers/project-controller.js'
import { ProjectService } from '../../src/modules/projects/services/project-service.js'
import { ProjectAssetController } from '../../src/modules/projects/controllers/project-asset-controller.js'
import { ProjectAssetRepository } from '../../src/modules/projects/repositories/project-asset-repository.js'
import { ProjectAssetService } from '../../src/modules/projects/services/project-asset-service.js'
import { GenerationTaskController } from '../../src/modules/projects/controllers/generation-task-controller.js'
import { GenerationTaskRepository } from '../../src/modules/projects/repositories/generation-task-repository.js'
import { GenerationTaskService } from '../../src/modules/projects/services/generation-task-service.js'
import { AuthController } from '../../src/modules/auth/controllers/auth-controller.js'
import { createAuthRateLimiter } from '../../src/modules/auth/middleware/auth-rate-limit.js'
import { UserRepository } from '../../src/modules/auth/repositories/user-repository.js'
import { JsonSessionStore } from '../../src/modules/auth/repositories/json-session-store.js'
import { AuthService } from '../../src/modules/auth/services/auth-service.js'
import { createSilentLogger } from '../../src/logger.js'

export interface TestContext {
  app: Express
  dataDir: string
  users: UserRepository
  cleanup: () => void
}

/** 每个用例使用独立的临时数据目录，避免用例之间互相污染。 */
export function createTestContext(
  options: {
    nodeEnv?: 'test' | 'production'
    trustProxyHops?: number
  } = {},
): TestContext {
  const dataDir = path.join(os.tmpdir(), `3d-studio-test-${randomUUID()}`)
  const nodeEnv = options.nodeEnv ?? 'test'
  const env: NodeJS.ProcessEnv = {
    DATA_DIR: dataDir,
    NODE_ENV: nodeEnv,
    TRUST_PROXY_HOPS: String(options.trustProxyHops ?? 0),
    LOG_TO_FILE: 'false',
    LOG_LEVEL: 'silent',
  }
  if (nodeEnv === 'production') {
    env.SESSION_SECRET = 'production-test-secret-with-at-least-32-bytes'
  }
  const config = loadConfig(env)
  const users = new UserRepository(config.usersFilePath)
  const sessions = new JsonSessionStore(config.sessionsFilePath)
  const projectRepository = new ProjectRepository(config.projectsDir, users)
  const projectAssets = new ProjectAssetRepository(config.assetsDir)
  const projectService = new ProjectService(projectRepository, projectAssets)
  const authService = new AuthService(users)
  const logger = createSilentLogger()
  const app = createApp({
    config,
    logger,
    storageHealth: () => users.isHealthy() && sessions.isHealthy() && projectRepository.isHealthy(),
    authController: new AuthController({
      service: authService,
      secureCookies: config.nodeEnv === 'production',
      securityLogger: logger.child({ logType: 'security' }),
    }),
    authRateLimiter: createAuthRateLimiter(),
    projectController: new ProjectController({
      service: projectService,
      logger,
    }),
    projectAssetController: new ProjectAssetController(
      new ProjectAssetService(projectService, projectAssets),
    ),
    generationTaskController: new GenerationTaskController(
      new GenerationTaskService(
        projectService,
        projectAssets,
        new GenerationTaskRepository(config.assetsDir),
      ),
    ),
    sessionStore: sessions,
  })

  return {
    app,
    dataDir,
    users,
    cleanup: () => {
      fs.rmSync(dataDir, { recursive: true, force: true })
    },
  }
}

export async function createAuthenticatedAgent(
  app: Express,
  email = 'modeler@example.test',
): Promise<{ agent: ReturnType<typeof request.agent>; csrfToken: string }> {
  const agent = request.agent(app)
  const csrfResponse = await agent.get(`${API_PREFIX}/auth/csrf`).expect(200)
  const csrfToken = (csrfResponse.body as { csrfToken: string }).csrfToken
  const registration = await agent
    .post(`${API_PREFIX}/auth/register`)
    .set(AUTH_CSRF_HEADER_NAME, csrfToken)
    .send({ email, password: 'test-password-1234' })
    .expect(201)

  return {
    agent,
    csrfToken: (registration.body as { csrfToken: string }).csrfToken,
  }
}
