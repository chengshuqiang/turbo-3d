import express from 'express'
import type { Router } from 'express'
import { daySpan, isValidDate } from '@3d-studio/utils'
import { MAX_QUERY_DAYS } from '../constants.js'
import { bearerAuth } from '../middleware/bearer-auth.js'
import { rateLimit } from '../middleware/rate-limit.js'
import { eventQuerySchema } from '../schemas/event-query.js'
import {
  EventBatchSchema,
  containsSensitiveContent,
  sanitizeEvent,
} from '../schemas/monitor-event.js'
import type { MonitorStorage } from '../storage.js'
import type { RequestIdStore } from '../types/http.js'
import { errorBody } from '../utils/http.js'

export interface EventRouterOptions {
  storage: MonitorStorage
  queryToken: string
  requestIds: RequestIdStore
  rateWindowMs: number
  rateMaxRequests: number
  maxRequestBytes: number
}

/** `/api/v1/events`：浏览器批量上报（无凭证）与只读查询（Bearer）。 */
export function createEventsRouter(options: EventRouterOptions): Router {
  const router = express.Router()

  router.use(
    rateLimit({
      windowMs: options.rateWindowMs,
      maxRequests: options.rateMaxRequests,
      requestIds: options.requestIds,
    }),
  )
  router.use(
    express.json({
      limit: `${options.maxRequestBytes}b`,
      strict: true,
      type: 'application/json',
    }),
  )

  router.post('/', async (request, response, next) => {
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
