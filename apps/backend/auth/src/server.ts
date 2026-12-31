import process from 'node:process'
import {
  createAccessTokenVerifier,
  createRefreshTokenVerifier,
  createTokenSigner,
} from '@3d-studio/auth-jwt'
import {
  EXIT_CODE_FAILURE,
  EXIT_CODE_OK,
  KEEP_ALIVE_TIMEOUT_MS,
  SHUTDOWN_TIMEOUT_MS,
} from '@/common/constant'
import { loadConfig, loadEnvFiles } from '@/config/auth-config'
import { createApp } from '@/app'
import { createLogger } from '@/logger'
import { AuthController } from '@/modules/auth/controllers/auth-controller'
import { createAuthRateLimiter } from '@/modules/auth/middleware/auth-rate-limit'
import { AuthService } from '@/modules/auth/services/auth-service'
import { JwtService } from '@/modules/tokens/jwt-service'
import { RefreshSessionRepository } from '@/modules/tokens/refresh-session-repository'
import { RefreshSessionService } from '@/modules/tokens/refresh-session-service'
import { UserRepository } from '@/modules/users/repositories/user-repository'
import { createBackendMonitor, loadBackendMonitorConfig } from '@/monitor'
import { createOriginGuard } from '@/middleware/origin-guard'
import { createRequireAccessToken } from '@/middleware/require-access-token'

loadEnvFiles()

const config = loadConfig()
const logger = createLogger(config)
const users = new UserRepository(config.usersFilePath)
const refreshSessions = new RefreshSessionRepository(config.refreshSessionsFilePath)

const signer = await createTokenSigner({
  issuer: config.jwt.issuer,
  audiences: config.jwt.audiences,
  kid: config.jwt.kid,
  privateKeyPem: config.jwt.privateKeyPem,
  publicKeyPem: config.jwt.publicKeyPem,
  accessTtlSeconds: config.jwt.accessTtlSeconds,
  refreshTtlSeconds: config.jwt.refreshTtlSeconds,
})
const jwtService = new JwtService(signer)
const verifierOptions = {
  issuer: config.jwt.issuer,
  audiences: config.jwt.audiences,
  publicKeyPem: config.jwt.publicKeyPem,
}
const sessionService = new RefreshSessionService({
  sessions: refreshSessions,
  users,
  jwt: jwtService,
  verifier: createRefreshTokenVerifier(verifierOptions),
  rotateGraceSeconds: config.jwt.rotateGraceSeconds,
})
const authController = new AuthController({
  service: new AuthService(users),
  sessions: sessionService,
  jwt: jwtService,
  cookie: config.cookie,
  securityLogger: logger.child({ logType: 'security' }),
})
const backendMonitor = createBackendMonitor(loadBackendMonitorConfig(config.nodeEnv))
const app = createApp({
  config,
  logger,
  storageHealth: () => users.isHealthy() && refreshSessions.isHealthy(),
  authController,
  loginRateLimiter: createAuthRateLimiter({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.loginMax,
  }),
  registerRateLimiter: createAuthRateLimiter({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.registerMax,
  }),
  requireAccessToken: createRequireAccessToken(createAccessTokenVerifier(verifierOptions)),
  originGuard: createOriginGuard(config.corsOrigins),
  backendMonitor,
})

const server = app.listen(config.port, config.host, () => {
  logger.info(
    {
      host: config.host,
      port: config.port,
      url: `http://${config.host}:${config.port}`,
      nodeEnv: config.nodeEnv,
      logToFile: config.logToFile,
    },
    'auth.server.started',
  )
})

// 超时策略：请求级超时 + 合理的 keep-alive，避免慢连接长期占用进程
server.requestTimeout = config.requestTimeoutMs
server.headersTimeout = config.requestTimeoutMs
server.keepAliveTimeout = KEEP_ALIVE_TIMEOUT_MS

server.on('error', (error: NodeJS.ErrnoException) => {
  logger.error({ err: error, port: config.port }, 'auth.server.error')
  process.exit(EXIT_CODE_FAILURE)
})

let shuttingDown = false

function shutdown(signal: NodeJS.Signals): void {
  if (shuttingDown) {
    return
  }
  shuttingDown = true
  logger.info({ signal }, 'auth.shutdown.started')
  // 尽量把队列里的监控事件发完；失败不影响业务进程退出
  void backendMonitor?.stop()

  const forceExitTimer = setTimeout(() => {
    logger.error({ signal }, 'auth.shutdown.forced')
    process.exit(EXIT_CODE_FAILURE)
  }, SHUTDOWN_TIMEOUT_MS)
  forceExitTimer.unref()

  server.close((error) => {
    if (error) {
      logger.error({ err: error }, 'auth.shutdown.closeFailed')
      process.exit(EXIT_CODE_FAILURE)
    }
    logger.info({ signal }, 'auth.shutdown.completed')
    process.exit(EXIT_CODE_OK)
  })
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'auth.unhandledRejection')
})

process.on('uncaughtException', (error) => {
  logger.error({ err: error }, 'auth.uncaughtException')
  process.exit(EXIT_CODE_FAILURE)
})
