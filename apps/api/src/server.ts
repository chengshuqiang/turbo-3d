import process from 'node:process'
import {
  EXIT_CODE_FAILURE,
  EXIT_CODE_OK,
  KEEP_ALIVE_TIMEOUT_MS,
  SHUTDOWN_TIMEOUT_MS,
} from './common/constant.js'
import { loadConfig, loadEnvFiles } from './config/app-config.js'
import { openDatabase } from './db/database.js'
import { ProjectRepository } from './modules/projects/repositories/project-repository.js'
import { ProjectController } from './modules/projects/controllers/project-controller.js'
import { ProjectService } from './modules/projects/services/project-service.js'
import { AuthController } from './modules/auth/controllers/auth-controller.js'
import { createAuthRateLimiter } from './modules/auth/middleware/auth-rate-limit.js'
import { UserRepository } from './modules/auth/repositories/user-repository.js'
import { SqliteSessionStore } from './modules/auth/repositories/sqlite-session-store.js'
import { AuthService } from './modules/auth/services/auth-service.js'
import { createApp } from './app.js'
import { createLogger } from './logger.js'

loadEnvFiles()

const config = loadConfig()
const logger = createLogger(config)
const db = openDatabase(config)
const repository = new ProjectRepository(db)
const userRepository = new UserRepository(db)
const authService = new AuthService(userRepository)
const authController = new AuthController({
  service: authService,
  secureCookies: config.nodeEnv === 'production',
})
const projectController = new ProjectController({
  service: new ProjectService(repository),
  logger,
})
const sessionStore = new SqliteSessionStore(db)
const app = createApp({
  config,
  logger,
  db,
  authController,
  authRateLimiter: createAuthRateLimiter(),
  projectController,
  sessionStore,
})

const server = app.listen(config.port, config.host, () => {
  logger.info(
    {
      host: config.host,
      port: config.port,
      nodeEnv: config.nodeEnv,
      dataDir: config.dataDir,
      logDir: config.logDir,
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
    try {
      db.close()
    } catch (closeError) {
      logger.warn({ err: closeError }, 'api.shutdown.dbCloseFailed')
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
