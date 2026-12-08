import { randomUUID, timingSafeEqual } from 'node:crypto'
import cors from 'cors'
import express from 'express'
import type { ErrorRequestHandler, Express, Request } from 'express'
import helmet from 'helmet'
import { z } from 'zod'
import {
  API_PREFIX,
  DEFAULT_QUERY_RESULTS,
  MAX_QUERY_DAYS,
  MAX_QUERY_RESULTS,
  MAX_TRACKED_CLIENTS,
  MONITOR_REQUEST_ID_HEADER,
} from './constants.js'
import type { MonitorConfig } from './config.js'
import { MonitorApiError } from './api-error.js'
import { createOpenApiDocument } from './openapi.js'
import { containsSensitiveContent, EventBatchSchema, sanitizeEvent } from './schemas.js'
import { MonitorStorage } from './storage.js'

type AppOptions = Pick<
  MonitorConfig,
  | 'queryToken'
  | 'rateWindowMs'
  | 'rateMaxRequests'
  | 'dataDir'
  | 'logDir'
  | 'dataRetentionDays'
  | 'logRetentionDays'
  | 'logLevel'
  | 'maxLogFileBytes'
  | 'maxRequestBytes'
  | 'maxDailyDataBytes'
  | 'corsOrigins'
>

interface RateWindow {
  startedAt: number
  requests: number
}

function constantTimeEqual(actual: string | undefined, expected: string): boolean {
  if (!actual) return false
  const actualBytes = Buffer.from(actual)
  const expectedBytes = Buffer.from(expected)
  if (actualBytes.length !== expectedBytes.length) {
    const padded = Buffer.alloc(expectedBytes.length)
    actualBytes.copy(padded, 0, 0, expectedBytes.length)
    timingSafeEqual(padded, expectedBytes)
    return false
  }
  return timingSafeEqual(actualBytes, expectedBytes)
}

function queryStringSchema() {
  return z
    .strictObject({
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      category: z
        .enum(['page', 'route', 'performance', 'js-error', 'resource-error', 'api', 'custom'])
        .optional(),
      app: z.string().min(1).max(128).optional(),
      limit: z.coerce.number().int().min(1).max(MAX_QUERY_RESULTS).default(DEFAULT_QUERY_RESULTS),
    })
    .strict()
}

function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(`${date}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

function errorBody(requestId: string, code: string, message: string) {
  return { error: { code, message, ...(requestId ? { requestId } : {}) } }
}

function isBodyParserError(error: unknown): error is Error & { status: number; type?: string } {
  return (
    error instanceof Error &&
    typeof error === 'object' &&
    'status' in error &&
    typeof error.status === 'number'
  )
}

export interface MonitorApp {
  app: Express
  storage: MonitorStorage
}

export function createApp(options: AppOptions): MonitorApp {
  const app = express()
  const storage = new MonitorStorage(options)
  const rateLimits = new Map<string, RateWindow>()
  const requestIds = new WeakMap<Request, string>()
  const requestIdOf = (request: Request): string => requestIds.get(request) ?? ''

  function recordLog(
    type: string,
    level: 'info' | 'warn' | 'error',
    fields: Parameters<MonitorStorage['writeLog']>[2],
  ): void {
    void storage.writeLog(type, level, fields).catch(() => {
      process.stderr.write('[monitor-api] structured log write failed\n')
    })
  }

  app.disable('x-powered-by')
  app.use(helmet())
  app.use((request, response, next) => {
    const requestId = randomUUID()
    requestIds.set(request, requestId)
    response.locals.requestId = requestId
    response.setHeader(MONITOR_REQUEST_ID_HEADER, requestId)
    response.setHeader('Cache-Control', 'no-store')
    next()
  })
  app.use((request, response, next) => {
    const startedAt = process.hrtime.bigint()
    response.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000
      const statusCode = response.statusCode
      const route = request.route?.path
      const path = route
        ? `${request.baseUrl}${String(route)}`.replace(/\/+$/, '') || '/'
        : `${API_PREFIX}/unmatched`
      const fields = {
        requestId: requestIdOf(request),
        method: request.method,
        route: path,
        statusCode,
        durationMs: Math.round(durationMs),
      }
      recordLog('access', statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info', fields)
      if (statusCode >= 500) recordLog('error', 'error', fields)
    })
    next()
  })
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

  app.get(`${API_PREFIX}/health`, async (_request, response, next) => {
    try {
      const healthy = await storage.isHealthy()
      response.status(healthy ? 200 : 503).json({
        status: healthy ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      next(error)
    }
  })
  app.get('/openapi.json', (_request, response) => response.json(createOpenApiDocument()))

  const eventsRouter = express.Router()
  eventsRouter.use((request, response, next) => {
    const now = Date.now()
    const client = request.ip ?? request.socket.remoteAddress ?? 'unknown'
    const current = rateLimits.get(client)

    if (!current || now - current.startedAt >= options.rateWindowMs) {
      if (rateLimits.size >= MAX_TRACKED_CLIENTS) {
        for (const [key, window] of rateLimits) {
          if (now - window.startedAt >= options.rateWindowMs) rateLimits.delete(key)
        }
      }
      if (rateLimits.size >= MAX_TRACKED_CLIENTS) {
        response
          .status(429)
          .json(errorBody(requestIdOf(request), 'RATE_LIMITED', 'Too many requests'))
        return
      }
      rateLimits.set(client, { startedAt: now, requests: 1 })
    } else {
      current.requests += 1
      if (current.requests > options.rateMaxRequests) {
        response
          .status(429)
          .json(errorBody(requestIdOf(request), 'RATE_LIMITED', 'Too many requests'))
        return
      }
    }
    next()
  })
  eventsRouter.use(
    express.json({
      limit: `${options.maxRequestBytes}b`,
      strict: true,
      type: 'application/json',
    }),
  )

  eventsRouter.post('/', async (request, response, next) => {
    const parsed = EventBatchSchema.safeParse(request.body)
    if (!parsed.success) {
      response
        .status(400)
        .json(errorBody(requestIdOf(request), 'VALIDATION_ERROR', 'Invalid event batch'))
      return
    }
    if (parsed.data.events.some((event) => containsSensitiveContent(event))) {
      response
        .status(400)
        .json(
          errorBody(
            requestIdOf(request),
            'PRIVACY_FIELD_REJECTED',
            'Sensitive fields are not accepted',
          ),
        )
      return
    }
    try {
      const events = parsed.data.events.map(sanitizeEvent)
      await storage.appendEvents(events)
      response.status(202).json({ accepted: events.length })
    } catch (error) {
      next(error)
    }
  })

  eventsRouter.get('/', async (request, response, next) => {
    const authorization = request.header('authorization')
    const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!constantTimeEqual(bearerToken, options.queryToken)) {
      response
        .status(401)
        .setHeader('WWW-Authenticate', 'Bearer')
        .json(
          errorBody(
            requestIdOf(request),
            'QUERY_AUTH_REQUIRED',
            'Query bearer token required or invalid',
          ),
        )
      return
    }
    const parsed = queryStringSchema().safeParse(request.query)
    if (
      !parsed.success ||
      !isValidDate(parsed.data.from) ||
      !isValidDate(parsed.data.to) ||
      parsed.data.from > parsed.data.to
    ) {
      response
        .status(400)
        .json(errorBody(requestIdOf(request), 'VALIDATION_ERROR', 'Invalid event query'))
      return
    }
    const from = Date.parse(`${parsed.data.from}T00:00:00.000Z`)
    const to = Date.parse(`${parsed.data.to}T00:00:00.000Z`)
    if (Math.floor((to - from) / 86_400_000) + 1 > MAX_QUERY_DAYS) {
      response
        .status(400)
        .json(
          errorBody(
            requestIdOf(request),
            'VALIDATION_ERROR',
            'Date range exceeds the maximum query window',
          ),
        )
      return
    }
    try {
      const result = await storage.queryEvents(parsed.data)
      response.status(200).json(result)
    } catch (error) {
      next(error)
    }
  })
  app.use(`${API_PREFIX}/events`, eventsRouter)

  app.use((request, response) => {
    response
      .status(404)
      .json(errorBody(requestIdOf(request), 'NOT_FOUND', `Route not found: ${request.method}`))
  })

  const errorHandler: ErrorRequestHandler = (error: unknown, request, response, _next) => {
    void _next
    if (response.headersSent) {
      response.end()
      return
    }
    const bodyParserError = isBodyParserError(error)
    const statusCode =
      error instanceof MonitorApiError ? error.status : bodyParserError ? error.status : 500
    const code =
      error instanceof MonitorApiError
        ? error.code
        : bodyParserError && error.status === 413
          ? 'PAYLOAD_TOO_LARGE'
          : bodyParserError && error.status === 400
            ? 'INVALID_JSON'
            : 'INTERNAL_ERROR'
    const message =
      error instanceof MonitorApiError && statusCode < 500
        ? error.message
        : statusCode === 507
          ? 'Daily event storage limit reached'
          : statusCode >= 500
            ? 'Internal server error'
            : 'Invalid request'
    response.status(statusCode).json(errorBody(requestIdOf(request), code, message))
    recordLog('error', statusCode >= 500 ? 'error' : 'warn', {
      requestId: requestIdOf(request),
      method: request.method,
      route: `${API_PREFIX}/unmatched`,
      statusCode,
    })
  }
  app.use(errorHandler)

  return { app, storage }
}
