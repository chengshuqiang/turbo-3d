import express from 'express'
import type { Router } from 'express'
import { daySpan, isValidDate } from '@3d-studio/utils'
import { MAX_QUERY_DAYS } from '@/constants'
import { bearerAuth } from '@/middleware/bearer-auth'
import { rateLimit } from '@/middleware/rate-limit'
import { aggregateQuerySchema } from '@/schemas/aggregate-query'
import type { QueryRouterOptions } from '@/types/http'
import { errorBody } from '@/utils/http'

/** `/api/v1/aggregate`：只读聚合查询，趋势与多维分布的计算下沉到服务端。 */
export function createAggregateRouter(options: QueryRouterOptions): Router {
  const router = express.Router()

  router.use(
    rateLimit({
      windowMs: options.rateWindowMs,
      maxRequests: options.rateMaxRequests,
      requestIds: options.requestIds,
    }),
  )

  router.get(
    '/',
    bearerAuth(options.queryToken, options.requestIds),
    async (request, response, next) => {
      const parsed = aggregateQuerySchema().safeParse(request.query)
      if (
        !parsed.success ||
        !isValidDate(parsed.data.from) ||
        !isValidDate(parsed.data.to) ||
        parsed.data.from > parsed.data.to
      ) {
        response
          .status(400)
          .json(
            errorBody(
              options.requestIds.get(request),
              'VALIDATION_ERROR',
              'Invalid aggregate query',
            ),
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
        const result = await options.storage.aggregateEvents(parsed.data)
        response.status(200).json(result)
      } catch (error) {
        next(error)
      }
    },
  )

  return router
}
