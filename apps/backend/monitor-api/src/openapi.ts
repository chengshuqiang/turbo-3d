import { z } from 'zod'
import { EventBatchSchema, MonitorEventSchema } from '@/schemas/monitor-event'

function componentSchema(schema: z.ZodType): Record<string, unknown> {
  const { $schema: _schemaDialect, ...generated } = z.toJSONSchema(schema, {
    target: 'openapi-3.0',
    unrepresentable: 'any',
  })
  void _schemaDialect
  return generated
}

const response = (description: string, schema?: Record<string, unknown>) => ({
  description,
  ...(schema ? { content: { 'application/json': { schema } } } : {}),
})

/** 成功响应统一外壳：data + msg + code。 */
const envelope = (dataSchema: Record<string, unknown>) => ({
  type: 'object',
  required: ['data', 'msg', 'code'],
  properties: {
    data: dataSchema,
    msg: { type: 'string' },
    code: { type: 'integer' },
  },
})

/** 失败响应外壳，data 承载请求 ID 等上下文。 */
const errorResponse = (description: string) =>
  response(description, { $ref: '#/components/schemas/ApiErrorBody' })

/** 聚合计数与聚合响应的 OpenAPI schema，与 `packages/shared` 的契约一一对应。 */
const aggregateCountSchema = {
  type: 'object',
  required: ['name', 'count'],
  properties: {
    name: { type: 'string' },
    count: { type: 'integer', minimum: 0 },
  },
  additionalProperties: false,
}

const aggregateResultSchema = {
  type: 'object',
  required: [
    'totalEvents',
    'bucket',
    'trend',
    'byCategory',
    'byErrorName',
    'byPage',
    'bySource',
    'byBrowser',
    'byDevice',
    'bySlowApi',
  ],
  properties: {
    totalEvents: { type: 'integer', minimum: 0 },
    bucket: { type: 'string', enum: ['hour', 'day'] },
    trend: {
      type: 'array',
      items: {
        type: 'object',
        required: ['bucket', 'events', 'errors', 'apiFailures'],
        properties: {
          bucket: { type: 'string', format: 'date-time' },
          events: { type: 'integer', minimum: 0 },
          errors: { type: 'integer', minimum: 0 },
          apiFailures: { type: 'integer', minimum: 0 },
        },
        additionalProperties: false,
      },
    },
    byCategory: { type: 'array', items: aggregateCountSchema },
    byErrorName: { type: 'array', items: aggregateCountSchema },
    byPage: { type: 'array', items: aggregateCountSchema },
    bySource: { type: 'array', items: aggregateCountSchema },
    byBrowser: { type: 'array', items: aggregateCountSchema },
    byDevice: { type: 'array', items: aggregateCountSchema },
    bySlowApi: { type: 'array', items: aggregateCountSchema },
  },
  additionalProperties: false,
}

export function createOpenApiDocument() {
  const schemas = {
    MonitorEvent: componentSchema(MonitorEventSchema),
    EventBatch: componentSchema(EventBatchSchema),
    MonitorAggregateResult: aggregateResultSchema,
    ApiErrorBody: {
      type: 'object',
      required: ['data', 'msg', 'code'],
      properties: {
        data: {
          type: 'object',
          properties: { requestId: { type: 'string' } },
          additionalProperties: false,
        },
        msg: { type: 'string' },
        code: { type: 'integer' },
      },
      additionalProperties: false,
    },
  }
  return {
    openapi: '3.0.3',
    info: {
      title: 'Monitor API',
      version: '0.1.0',
      description: 'Independent telemetry collection, storage, and read-only event query API.',
    },
    servers: [{ url: '/' }],
    paths: {
      '/api/v1/health': {
        get: {
          operationId: 'getHealth',
          summary: 'Check monitoring service health',
          responses: {
            '200': {
              description: 'Service is healthy',
              content: {
                'application/json': {
                  schema: envelope({
                    type: 'object',
                    required: ['status', 'timestamp'],
                    properties: {
                      status: { type: 'string', enum: ['ok', 'degraded'] },
                      timestamp: { type: 'string', format: 'date-time' },
                    },
                    additionalProperties: false,
                  }),
                },
              },
            },
          },
        },
      },
      '/api/v1/events': {
        post: {
          operationId: 'ingestEvents',
          summary: 'Ingest telemetry events',
          description:
            'No browser credential is required. Request size, batch size, rate, field lengths, and daily storage are bounded.',
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: { $ref: '#/components/schemas/EventBatch' } },
            },
          },
          responses: {
            '202': response(
              'Events accepted',
              envelope({
                type: 'object',
                required: ['accepted'],
                properties: { accepted: { type: 'integer', minimum: 1 } },
                additionalProperties: false,
              }),
            ),
            '400': errorResponse('Invalid, oversized, or privacy-sensitive input'),
            '413': errorResponse('Request body exceeds the configured limit'),
            '429': errorResponse('Ingestion request rate limit exceeded'),
          },
        },
        get: {
          operationId: 'queryEvents',
          summary: 'Query accepted telemetry events',
          description:
            'Requires an Access JWT from the auth service or the static MONITOR_QUERY_TOKEN. from/to are UTC dates and span at most 31 days.',
          security: [{ MonitorQueryToken: [] }],
          parameters: [
            {
              name: 'from',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
            {
              name: 'category',
              in: 'query',
              required: false,
              schema: {
                type: 'string',
                enum: [
                  'page',
                  'route',
                  'performance',
                  'js-error',
                  'resource-error',
                  'api',
                  'custom',
                ],
              },
            },
            {
              name: 'source',
              in: 'query',
              required: false,
              description: 'Event origin: browser SDK (frontend) or Node SDK (backend)',
              schema: { type: 'string', enum: ['frontend', 'backend'] },
            },
            {
              name: 'app',
              in: 'query',
              required: false,
              schema: { type: 'string', minLength: 1, maxLength: 128 },
            },
            {
              name: 'limit',
              in: 'query',
              required: false,
              schema: { type: 'integer', minimum: 1, maximum: 500, default: 100 },
            },
          ],
          responses: {
            '200': response(
              'Events returned newest first',
              envelope({
                type: 'object',
                required: ['events', 'hasMore'],
                properties: {
                  events: { type: 'array', items: { $ref: '#/components/schemas/MonitorEvent' } },
                  hasMore: { type: 'boolean' },
                },
                additionalProperties: false,
              }),
            ),
            '400': errorResponse('Invalid query or date range'),
            '401': errorResponse('Access JWT or query token required or invalid'),
          },
        },
      },
      '/api/v1/aggregate': {
        get: {
          operationId: 'aggregateEvents',
          summary: 'Aggregate telemetry events by time bucket and dimensions',
          description:
            'Requires the same Access JWT or static query token. Server-side aggregation keeps trend and distribution computation out of the dashboard.',
          security: [{ MonitorQueryToken: [] }],
          parameters: [
            {
              name: 'from',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
            {
              name: 'source',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['frontend', 'backend'] },
            },
            {
              name: 'app',
              in: 'query',
              required: false,
              schema: { type: 'string', minLength: 1, maxLength: 128 },
            },
            {
              name: 'bucket',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: ['hour', 'day'], default: 'day' },
            },
          ],
          responses: {
            '200': response(
              'Aggregated totals, trend, and dimension distributions',
              envelope({ $ref: '#/components/schemas/MonitorAggregateResult' }),
            ),
            '400': errorResponse('Invalid query or date range'),
            '401': errorResponse('Access JWT or query token required or invalid'),
          },
        },
      },
    },
    components: {
      securitySchemes: {
        MonitorQueryToken: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT or static query token',
        },
      },
      schemas,
    },
  }
}
