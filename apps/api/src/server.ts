import process from 'node:process'
import {
  EXIT_CODE_FAILURE,
  EXIT_CODE_OK,
  KEEP_ALIVE_TIMEOUT_MS,
  SHUTDOWN_TIMEOUT_MS,
} from './common/constant.js'
import { loadConfig, loadEnvFiles } from './config/app-config.js'
import { migrateLegacySqliteData } from './db/legacy-sqlite-migration.js'
import { ProjectRepository } from './modules/projects/repositories/project-repository.js'
import { ProjectController } from './modules/projects/controllers/project-controller.js'
import { ProjectAssetController } from './modules/projects/controllers/project-asset-controller.js'
import { ProjectAssetRepository } from './modules/projects/repositories/project-asset-repository.js'
import { ProjectAssetService } from './modules/projects/services/project-asset-service.js'
import { GenerationTaskController } from './modules/projects/controllers/generation-task-controller.js'
import { GenerationTaskRepository } from './modules/projects/repositories/generation-task-repository.js'
import { GenerationTaskService } from './modules/projects/services/generation-task-service.js'
import { ProjectService } from './modules/projects/services/project-service.js'
import { AuthController } from './modules/auth/controllers/auth-controller.js'
import { createAuthRateLimiter } from './modules/auth/middleware/auth-rate-limit.js'
import { UserRepository } from './modules/auth/repositories/user-repository.js'
import { JsonSessionStore } from './modules/auth/repositories/json-session-store.js'
import { AuthService } from './modules/auth/services/auth-service.js'
import { createApp } from './app.js'
import { createLogger } from './logger.js'

loadEnvFiles()

const config = loadConfig()
const logger = createLogger(config)
const userRepository = new UserRepository(config.usersFilePath)
const sessionStore = new JsonSessionStore(config.sessionsFilePath)
const repository = new ProjectRepository(config.projectsDir, userRepository)
const projectAssetRepository = new ProjectAssetRepository(config.assetsDir)
const projectService = new ProjectService(repository, projectAssetRepository)
migrateLegacySqliteData(config, {
  users: userRepository,
  sessions: sessionStore,
  projects: repository,
})
const authService = new AuthService(userRepository)
const authController = new AuthController({
  service: authService,
  secureCookies: config.nodeEnv === 'production',
  securityLogger: logger.child({ logType: 'security' }),
})
const projectController = new ProjectController({
  service: projectService,
  logger,
})
const projectAssetController = new ProjectAssetController(
  new ProjectAssetService(projectService, projectAssetRepository),
)
const generationTaskController = new GenerationTaskController(
  new GenerationTaskService(
    projectService,
    projectAssetRepository,
    new GenerationTaskRepository(config.assetsDir),
  ),
)
const app = createApp({
  config,
  logger,
  storageHealth: () =>
    userRepository.isHealthy() && sessionStore.isHealthy() && repository.isHealthy(),
  authController,
  authRateLimiter: createAuthRateLimiter(),
  projectController,
  projectAssetController,
  generationTaskController,
  sessionStore,
})

const server = app.listen(config.port, config.host, () => {
  logger.info(
    {
      host: config.host,
      port: config.port,
      nodeEnv: config.nodeEnv,
      logToFile: config.logToFile,
    },
    'api.server.started',
  )
})

// 超时策略：请求级超时 + 合理的 keep-alive，避免慢连接长期占用进程
server.requestTimeout = config.requestTimeoutMs
server.headersTimeout = config.requestTimeoutMs
server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS

server.on('error', (error: NodeJS.ErrnoException) => {
  logger.error({ err: error, port: config.port }, 'api.server.error')
  process.exit(EXIT_CODE_FAILURE)
})

let shuttingDown = false

function shutdown(signal: NodeJS.Signals): void {
  if (shuttingDown) {
    return
  }
  shuttingDown = true
  logger.info({ signal }, 'api.shutdown.started')

  const forceExitTimer = setTimeout(() => {
    logger.error({ signal }, 'api.shutdown.forced')
    process.exit(EXIT_CODE_FAILURE)
  }, SHUTDOWN_TIMEOUT_MS)
  forceExitTimer.unref()

  server.close((error) => {
    if (error) {
      logger.error({ err: error }, 'api.shutdown.closeFailed')
      process.exit(EXIT_CODE_FAILURE)
    }
    logger.info({ signal }, 'api.shutdown.completed')
    process.exit(EXIT_CODE_OK)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'api.unhandledRejection')
})

process.on('uncaughtException', (error) => {
  logger.error({ err: error }, 'api.uncaughtException')
  process.exit(EXIT_CODE_FAILURE)
})
