import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { API_PREFIX, MONITOR_REQUEST_ID_HEADER } from './constants.ts'
import { accessLog } from './middleware/access-log.ts'
import { errorHandler } from './middleware/error-handler.ts'
import { createRequestIdStore, requestContext } from './middleware/request-context.ts'
import { createOpenApiDocument } from './openapi.ts'
import { createEventsRouter } from './routes/events.ts'
import { healthHandler } from './routes/health.ts'
import { MonitorStorage } from './storage.ts'
import type { AppOptions, LogRecorder, LogSeverity, MonitorApp } from './types/index.ts'
import { errorBody } from './utils/http.ts'

export function createApp(options: AppOptions): MonitorApp {
  const app = express()
  const storage = new MonitorStorage(options)
  const requestIds = createRequestIdStore()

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
      credentials: false,
      maxAge: 600,
    }),
  )

  app.get(`${API_PREFIX}/health`, healthHandler(storage))
  app.get('/openapi.json', (_request, response) => response.json(createOpenApiDocument()))
  app.use(
    `${API_PREFIX}/events`,
    createEventsRouter({
      storage,
      queryToken: options.queryToken,
      requestIds,
      rateWindowMs: options.rateWindowMs,
      rateMaxRequests: options.rateMaxRequests,
      maxRequestBytes: options.maxRequestBytes,
    }),
  )

  app.use((request, response) => {
    response
      .status(404)
      .json(errorBody(requestIds.get(request), 'NOT_FOUND', `Route not found: ${request.method}`))
  })

  app.use(errorHandler({ requestIds, record }))

  return { app, storage }
}
