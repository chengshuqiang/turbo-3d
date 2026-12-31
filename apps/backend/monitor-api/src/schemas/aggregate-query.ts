import { z } from 'zod'
import { DEFAULT_AGGREGATE_BUCKET, MAX_APP_NAME_LENGTH, SOURCE_VALUES } from '@/constants'

/** 聚合查询的时间分桶粒度。 */
const AGGREGATE_BUCKETS = ['hour', 'day'] as const

/** GET /api/v1/aggregate 的查询参数契约。 */
export function aggregateQuerySchema() {
  return z
    .strictObject({
      from: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      to: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      source: z.enum(SOURCE_VALUES).optional(),
      app: z.string().min(1).max(MAX_APP_NAME_LENGTH).optional(),
      bucket: z.enum(AGGREGATE_BUCKETS).default(DEFAULT_AGGREGATE_BUCKET),
    })
    .strict()
}
