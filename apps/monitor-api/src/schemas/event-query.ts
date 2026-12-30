import { z } from 'zod'
import {
  DEFAULT_QUERY_RESULTS,
  EVENT_CATEGORIES,
  MAX_APP_NAME_LENGTH,
  MAX_QUERY_RESULTS,
  SOURCE_VALUES,
} from '@/constants'

/** GET /api/v1/events 的查询参数契约。 */
export function eventQuerySchema() {
  return z
    .strictObject({
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      category: z.enum(EVENT_CATEGORIES).optional(),
      source: z.enum(SOURCE_VALUES).optional(),
      app: z.string().min(1).max(MAX_APP_NAME_LENGTH).optional(),
      limit: z.coerce.number().int().min(1).max(MAX_QUERY_RESULTS).default(DEFAULT_QUERY_RESULTS),
    })
    .strict()
}
