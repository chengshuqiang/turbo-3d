import cors from 'cors'
import express from 'express'
import type { Express } from 'express'
import session from 'express-session'
import helmet from 'helmet'
import type { Logger } from 'pino'
import { API_PREFIX, AUTH_CSRF_HEADER_NAME } from '@3d-studio/shared'
import { AUTH_SESSION_COOKIE_NAME } from './common/constant.js'
import { createErrorHandler, createNotFoundHandler } from './middleware/error-handler.js'
import { createRequestContext } from './middleware/request-context.js'
import { createRequestLogger } from './middleware/request-logger.js'
import { requireCsrfToken } from './middleware/require-csrf-token.js'
import { createApiRouter } from './routes/index.js'
import type { JsonSessionStore } from './modules/auth/repositories/json-session-store.js'
import type { AuthController } from './modules/auth/controllers/auth-controller.js'
import type { ProjectController } from './modules/projects/controllers/project-controller.js'
import type { ProjectAssetController } from './modules/projects/controllers/project-asset-controller.js'
import type { GenerationTaskController } from './modules/projects/controllers/generation-task-controller.js'
import type { AppConfig } from './types/index.js'
import type { RequestHandler } from 'express'

/** CORS 预检结果缓存时间（秒）。 */
const CORS_MAX_AGE_SECONDS = 600

export interface AppDependencies {
  config: AppConfig
  logger: Logger
  storageHealth: () => boolean
  authController: AuthController
  authRateLimiter: RequestHandler
  projectController: ProjectController
  projectAssetController: ProjectAssetController
  generationTaskController: GenerationTaskController
  sessionStore: JsonSessionStore
}

/** 组装 Express 应用。与进程启动解耦，便于测试直接注入依赖。 */
export function createApp({
  config,
  logger,
  storageHealth,
  authController,
  authRateLimiter,
  projectController,
  projectAssetController,
  generationTaskController,
  sessionStore,
}: AppDependencies): Express {
  const app = express()
  const allowedOrigins = new Set(config.corsOrigins)

  sessionStore.on('error', (error: unknown) => {
    logger.error({ err: error }, 'session.store.error')
  })

  app.set('trust proxy', config.trustProxyHops)
  app.disable('x-powered-by')
  app.use(helmet())
  app.use(
    cors({
      origin(origin, callback) {
        // 无 Origin 的请求（curl、同源、服务端调用）默认放行；
        // 不在白名单时不抛错，交由浏览器按缺失 CORS 头拦截。
        callback(null, !origin || allowedOrigins.has(origin))
      },
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      credentials: true,
      allowedHeaders: ['Content-Type', 'x-request-id', AUTH_CSRF_HEADER_NAME],
      exposedHeaders: ['x-request-id'],
      maxAge: CORS_MAX_AGE_SECONDS,
    }),
  )
  app.use(createRequestContext())
  app.use(createRequestLogger(logger))

  // 请求上下文必须在 body 解析之前，保证解析失败（400/413）也有 requestId 与访问日志
  app.use(express.json({ limit: config.requestBodyLimit }))
  app.use(
    session({
      name: AUTH_SESSION_COOKIE_NAME,
      secret: config.sessionSecret,
      store: sessionStore,
      resave: false,
      saveUninitialized: false,
      cookie: {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.nodeEnv === 'production',
        maxAge: config.sessionMaxAgeMs,
        path: '/',
      },
    }),
  )
  app.use(requireCsrfToken)

  app.use(
    API_PREFIX,
    createApiRouter({
      storageHealth,
      authController,
      authRateLimiter,
      projectController,
      projectAssetController,
      generationTaskController,
    }),
  )
  app.use(createNotFoundHandler())
  app.use(createErrorHandler(logger))

  return app
}
