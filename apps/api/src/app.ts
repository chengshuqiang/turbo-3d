import cors from 'cors'
import express from 'express'
import type { Express } from 'express'
import helmet from 'helmet'
import type { Logger } from 'pino'
import type { DatabaseSync } from 'node:sqlite'
import { API_PREFIX } from '@3d-studio/shared'
import { createErrorHandler, createNotFoundHandler } from './middleware/error-handler.js'
import { createRequestContext } from './middleware/request-context.js'
import { createRequestLogger } from './middleware/request-logger.js'
import { createApiRouter } from './routes/index.js'
import type { ProjectRepository } from './repositories/project-repository.js'
import type { AppConfig } from './types/index.js'

/** CORS 预检结果缓存时间（秒）。 */
const CORS_MAX_AGE_SECONDS = 600

export interface AppDependencies {
  config: AppConfig
  logger: Logger
  db: DatabaseSync
  repository: ProjectRepository
}

/** 组装 Express 应用。与进程启动解耦，便于测试直接注入依赖。 */
export function createApp({ config, logger, db, repository }: AppDependencies): Express {
  const app = express()
  const allowedOrigins = new Set(config.corsOrigins)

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
      allowedHeaders: ['Content-Type', 'x-request-id'],
      exposedHeaders: ['x-request-id'],
      maxAge: CORS_MAX_AGE_SECONDS,
    }),
  )
  app.use(createRequestContext())
  app.use(createRequestLogger(logger))

  // 请求上下文必须在 body 解析之前，保证解析失败（400/413）也有 requestId 与访问日志
  app.use(express.json({ limit: config.requestBodyLimit }))

  app.use(API_PREFIX, createApiRouter({ db, repository, logger }))
  app.use(createNotFoundHandler())
  app.use(createErrorHandler(logger))

  return app
}
