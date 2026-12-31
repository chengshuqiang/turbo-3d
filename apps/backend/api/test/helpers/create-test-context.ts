import { generateKeyPairSync, randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import type { Express } from 'express'
import request from 'supertest'
import { AUTH_ACCESS_TOKEN_HEADER_NAME, AUTH_ACCESS_TOKEN_PREFIX } from '@3d-studio/shared'
import { createAccessTokenVerifier, createTokenSigner } from '@3d-studio/auth-jwt'
import { createApp } from '@/app'
import { loadConfig } from '@/config/app-config'
import { createRequireAccessToken } from '@/middleware/require-access-token'
import { createSilentLogger } from '@/logger'
import { ProjectRepository } from '@/modules/projects/repositories/project-repository'
import { ProjectController } from '@/modules/projects/controllers/project-controller'
import { ProjectService } from '@/modules/projects/services/project-service'
import { ProjectAssetController } from '@/modules/projects/controllers/project-asset-controller'
import { ProjectAssetRepository } from '@/modules/projects/repositories/project-asset-repository'
import { ProjectAssetService } from '@/modules/projects/services/project-asset-service'
import { GenerationTaskController } from '@/modules/projects/controllers/generation-task-controller'
import { GenerationTaskRepository } from '@/modules/projects/repositories/generation-task-repository'
import { GenerationTaskService } from '@/modules/projects/services/generation-task-service'

/** 测试用 RSA 密钥对只生成一次，避免每个用例都做一次密钥运算。 */
const TEST_KEY_PAIR = (() => {
  const { privateKey, publicKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  })
  return { privateKeyPem: privateKey, publicKeyPem: publicKey }
})()

const TEST_SIGNER = await createTokenSigner({
  issuer: '3d-studio-auth',
  audiences: ['3d-studio-api'],
  kid: 'test-key',
  privateKeyPem: TEST_KEY_PAIR.privateKeyPem,
  publicKeyPem: TEST_KEY_PAIR.publicKeyPem,
  accessTtlSeconds: 1800,
  refreshTtlSeconds: 604800,
})

type SupertestClient = ReturnType<typeof request>

/** 每次请求都自动带上 Authorization 头的测试客户端。 */
export interface AuthenticatedAgent {
  get: SupertestClient['get']
  post: SupertestClient['post']
  put: SupertestClient['put']
  delete: SupertestClient['delete']
  patch: SupertestClient['patch']
}

/** 已认证的测试身份。 */
export interface AuthenticatedTestUser {
  agent: AuthenticatedAgent
  token: string
  userId: string
}

export interface TestContext {
  app: Express
  dataDir: string
  /** 为指定邮箱签发 Access Token；同一邮箱在同一个 context 内复用用户 ID。 */
  signIn: (email?: string) => Promise<AuthenticatedTestUser>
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
  const env: NodeJS.ProcessEnv = {
    DATA_DIR: dataDir,
    NODE_ENV: options.nodeEnv ?? 'test',
    TRUST_PROXY_HOPS: String(options.trustProxyHops ?? 0),
    LOG_TO_FILE: 'false',
    LOG_LEVEL: 'silent',
  }
  const config = loadConfig(env)
  const projectRepository = new ProjectRepository(config.projectsDir)
  const projectAssets = new ProjectAssetRepository(config.assetsDir)
  const projectService = new ProjectService(projectRepository, projectAssets)
  const logger = createSilentLogger()
  const verifier = createAccessTokenVerifier({
    issuer: config.jwtIssuer,
    audiences: config.jwtAudiences,
    publicKeyPem: TEST_KEY_PAIR.publicKeyPem,
  })
  const app = createApp({
    config,
    logger,
    storageHealth: () => projectRepository.isHealthy(),
    requireAccessToken: createRequireAccessToken(verifier),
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
  })

  const userIds = new Map<string, string>()

  return {
    app,
    dataDir,
    async signIn(email = 'modeler@example.test'): Promise<AuthenticatedTestUser> {
      let userId = userIds.get(email)
      if (!userId) {
        userId = randomUUID()
        userIds.set(email, userId)
      }
      const signed = await TEST_SIGNER.signAccessToken({ userId, email })
      const token = `${AUTH_ACCESS_TOKEN_PREFIX}${signed.token}`
      const client = request(app)
      return {
        agent: {
          get: (path) => client.get(path).set(AUTH_ACCESS_TOKEN_HEADER_NAME, token),
          post: (path) => client.post(path).set(AUTH_ACCESS_TOKEN_HEADER_NAME, token),
          put: (path) => client.put(path).set(AUTH_ACCESS_TOKEN_HEADER_NAME, token),
          delete: (path) => client.delete(path).set(AUTH_ACCESS_TOKEN_HEADER_NAME, token),
          patch: (path) => client.patch(path).set(AUTH_ACCESS_TOKEN_HEADER_NAME, token),
        },
        token,
        userId,
      }
    },
    cleanup: () => {
      fs.rmSync(dataDir, { recursive: true, force: true })
    },
  }
}
