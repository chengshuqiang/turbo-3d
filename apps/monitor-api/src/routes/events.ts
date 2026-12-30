import express from 'express'
import type { Request, Router } from 'express'
import { daySpan, isValidDate } from '@3d-studio/utils'
import { MAX_QUERY_DAYS } from '@/constants'
import { bearerAuth } from '@/middleware/bearer-auth'
import { rateLimit } from '@/middleware/rate-limit'
import { eventQuerySchema } from '@/schemas/event-query'
import { EventBatchSchema, containsSensitiveContent, sanitizeEvent } from '@/schemas/monitor-event'
import type { EventRouterOptions } from '@/types/http'
import { clientAddress, errorBody } from '@/utils/http'

/** 上报批次的应用标识：用于「IP + 应用」维度的限流键。 */
function batchApp(request: Request): string {
  const body: unknown = request.body
  if (body === null || typeof body !== 'object') return '-'
  const events = (body as { events?: unknown }).events
  if (!Array.isArray(events) || events.length === 0) return '-'
  const first: unknown = events[0]
  if (first === null || typeof first !== 'object') return '-'
  const app = (first as { app?: unknown }).app
  return typeof app === 'string' && app.length > 0 ? app : '-'
}

/** `/api/v1/events`：浏览器批量上报（无凭证）与只读查询（Bearer）。 */
export function createEventsRouter(options: EventRouterOptions): Router {
  const router = express.Router()

  // 先解析 body：上报侧限流键需要读取批次里的 app。
  router.use(
    express.json({
      limit: `${options.maxRequestBytes}b`,
      strict: true,
      type: 'application/json',
    }),
  )

  // 上报侧按「IP + 应用」限流，避免单应用刷爆配额；查询侧维持按 IP 限流。
  const ingestLimiter = rateLimit({
    windowMs: options.rateWindowMs,
    maxRequests: options.rateMaxRequests,
    requestIds: options.requestIds,
    keyOf: (request) => `${clientAddress(request)}:${batchApp(request)}`,
  })
  const queryLimiter = rateLimit({
    windowMs: options.rateWindowMs,
    maxRequests: options.rateMaxRequests,
    requestIds: options.requestIds,
  })

  router.post('/', ingestLimiter, async (request, response, next) => {
    const parsed = EventBatchSchema.safeParse(request.body)
    if (!parsed.success) {
      response
        .status(400)
        .json(errorBody(options.requestIds.get(request), 'VALIDATION_ERROR', 'Invalid event batch'))
      return
    }
    if (parsed.data.events.some((event) => containsSensitiveContent(event))) {
      response
        .status(400)
        .json(
          errorBody(
            options.requestIds.get(request),
            'PRIVACY_FIELD_REJECTED',
            'Sensitive fields are not accepted',
          ),
        )
      return
    }
    try {
      const events = parsed.data.events.map(sanitizeEvent)
      await options.storage.appendEvents(events)
      response.status(202).json({ accepted: events.length })
    } catch (error) {
      next(error)
    }
  })

  router.get(
    '/',
    queryLimiter,
    bearerAuth(options.queryToken, options.requestIds),
    async (request, response, next) => {
      const parsed = eventQuerySchema().safeParse(request.query)
      if (
        !parsed.success ||
        !isValidDate(parsed.data.from) ||
        !isValidDate(parsed.data.to) ||
        parsed.data.from > parsed.data.to
      ) {
        response
          .status(400)
          .json(
            errorBody(options.requestIds.get(request), 'VALIDATION_ERROR', 'Invalid event query'),
          )
        return
      }
      if (daySpan(parsed.data.from, parsed.data.to) > MAX_QUERY_DAYS) {
        response
          .status(400)
          .json(
            errorBody(
              options.requestIds.get(request),
              'VALIDATION_ERROR',
              'Date range exceeds the maximum query window',
            ),
          )
        return
      }
      try {
        const result = await options.storage.queryEvents(parsed.data)
        response.status(200).json(result)
      } catch (error) {
        next(error)
      }
    },
  )

  return router
}
