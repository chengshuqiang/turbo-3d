import cors from 'cors'
import express from 'express'
import type { Express } from 'express'
import helmet from 'helmet'
import { API_PREFIX } from '@3d-studio/shared'
import { CORS_MAX_AGE_SECONDS, REQUEST_ID_HEADER } from '@/common/constant'
import { createErrorHandler, createNotFoundHandler } from '@/middleware/error-handler'
import { createRequestContext } from '@/middleware/request-context'
import { createRequestLogger } from '@/middleware/request-logger'
import { createApiRouter } from '@/routes/index'
import type { AppDependencies } from '@/types/index'

/** 组装 Express 应用。与进程启动解耦，便于测试直接注入依赖。 */
export function createApp({
  config,
  logger,
  storageHealth,
  requireAccessToken,
  projectController,
  projectAssetController,
  generationTaskController,
  backendMonitor,
}: AppDependencies): Express {
  const app = express()
  const allowedOrigins = new Set(config.corsOrigins)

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
      allowedHeaders: ['Content-Type', 'Authorization', REQUEST_ID_HEADER],
      exposedHeaders: [REQUEST_ID_HEADER],
      maxAge: CORS_MAX_AGE_SECONDS,
    }),
  )
  app.use(createRequestContext())
  app.use(createRequestLogger(logger))

  // 监控中间件早于业务路由注册，才能拿到完整耗时与最终状态码
  if (backendMonitor) app.use(backendMonitor.requestMiddleware())

  // 请求上下文必须在 body 解析之前，保证解析失败（400/413）也有 requestId 与访问日志
  app.use(express.json({ limit: config.requestBodyLimit }))

  app.use(
    API_PREFIX,
    createApiRouter({
      storageHealth,
      requireAccessToken,
      projectController,
      projectAssetController,
      generationTaskController,
    }),
  )
  app.use(createNotFoundHandler())
  // 错误中间件先采集异常堆栈，再把错误交给原有错误处理链输出统一响应
  if (backendMonitor) app.use(backendMonitor.errorMiddleware())
  app.use(createErrorHandler(logger))

  return app
}
