import { createAccessTokenVerifier } from '@3d-studio/auth-jwt'
import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { API_PREFIX, MONITOR_REQUEST_ID_HEADER } from '@/constants'
import { accessLog } from '@/middleware/access-log'
import { errorHandler } from '@/middleware/error-handler'
import { createRequestIdStore, requestContext } from '@/middleware/request-context'
import { createOpenApiDocument } from '@/openapi'
import { createAggregateRouter } from '@/routes/aggregate'
import { createEventsRouter } from '@/routes/events'
import { healthHandler } from '@/routes/health'
import { MonitorStorage } from '@/storage'
import type { AppOptions, LogRecorder, LogSeverity, MonitorApp } from '@/types/index'
import { errorBody } from '@/utils/http'

export function createApp(options: AppOptions): MonitorApp {
  const app = express()
  const storage = new MonitorStorage(options)
  const requestIds = createRequestIdStore()
  const queryAuth = {
    staticToken: options.queryToken === '' ? null : options.queryToken,
    accessTokenVerifier: options.jwt.jwksUrl
      ? createAccessTokenVerifier({
          issuer: options.jwt.issuer,
          audiences: [options.jwt.audience],
          jwksUrl: options.jwt.jwksUrl,
        })
      : null,
  }

  const record: LogRecorder = (type: string, level: LogSeverity, fields) => {
    void storage.writeLog(type, level, fields).catch(() => {
      process.stderr.write('[monitor-api] structured log write failed\n')
    })
  }

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(requestContext(requestIds))
  app.use(accessLog({ requestIds, record }))
  app.use(
    cors({
      origin(origin, callback) {
        callback(null, !origin || options.corsOrigins.includes(origin))
      },
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', MONITOR_REQUEST_ID_HEADER],
      exposedHeaders: [MONITOR_REQUEST_ID_HEADER],
      // sendBeacon 固定以 credentials mode=include 发送，预检要求该响应头为 true；
      // 这里只回显白名单内的具体 Origin，不会退化成通配符。
      credentials: true,
      maxAge: 600,
    }),
  )

  app.get(`${API_PREFIX}/health`, healthHandler(storage))
  app.get('/openapi.json', (_request, response) => response.json(createOpenApiDocument()))
  app.use(
    `${API_PREFIX}/events`,
    createEventsRouter({
      storage,
      queryAuth,
      requestIds,
      rateWindowMs: options.rateWindowMs,
      rateMaxRequests: options.rateMaxRequests,
      maxRequestBytes: options.maxRequestBytes,
    }),
  )
  app.use(
    `${API_PREFIX}/aggregate`,
    createAggregateRouter({
      storage,
      queryAuth,
      requestIds,
      rateWindowMs: options.rateWindowMs,
      rateMaxRequests: options.rateMaxRequests,
    }),
  )

  app.use((request, response) => {
    response
      .status(404)
      .json(errorBody(requestIds.get(request), `Route not found: ${request.method}`, 404))
  })

  app.use(errorHandler({ requestIds, record }))

  return { app, storage }
}
