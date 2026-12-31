import cors from 'cors'
import express from 'express'
import type { Express } from 'express'
import helmet from 'helmet'
import { API_PREFIX, AUTH_CLIENT_HEADER_NAME } from '@3d-studio/shared'
import { CORS_MAX_AGE_SECONDS, HEALTH_ROUTE, REQUEST_ID_HEADER } from '@/common/constant'
import { createErrorHandler, createNotFoundHandler } from '@/middleware/error-handler'
import { createRequestContext } from '@/middleware/request-context'
import { createRequestLogger } from '@/middleware/request-logger'
import { createApiRouter } from '@/routes/index'
import { createHealthRouter } from '@/routes/health-route'
import type { AppDependencies } from '@/types/index'

/** 组装 Express 应用。与进程启动解耦，便于测试直接注入依赖。 */
export function createApp({
  config,
  logger,
  storageHealth,
  authController,
  loginRateLimiter,
  registerRateLimiter,
  requireAccessToken,
  originGuard,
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
      methods: ['GET', 'POST', 'OPTIONS'],
      credentials: true,
      allowedHeaders: ['Content-Type', AUTH_CLIENT_HEADER_NAME, REQUEST_ID_HEADER],
      exposedHeaders: [REQUEST_ID_HEADER],
      maxAge: CORS_MAX_AGE_SECONDS,
    }),
  )
  app.use(createRequestContext())
  app.use(createRequestLogger(logger))

  // 监控中间件早于业务路由注册，才能拿到完整耗时与最终状态码
  if (backendMonitor) app.use(backendMonitor.requestMiddleware())

  app.use(express.json({ limit: config.requestBodyLimit }))
  app.use(HEALTH_ROUTE, createHealthRouter(storageHealth))
  app.use(
    API_PREFIX,
    createApiRouter({
      authController,
      loginRateLimiter,
      registerRateLimiter,
      requireAccessToken,
      originGuard,
    }),
  )
  app.use(createNotFoundHandler())
  // 错误中间件先采集异常堆栈，再把错误交给统一错误处理链输出
  if (backendMonitor) app.use(backendMonitor.errorMiddleware())
  app.use(createErrorHandler(logger))

  return app
}
