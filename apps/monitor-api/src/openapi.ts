import { z } from 'zod'
import { EventBatchSchema, MonitorEventSchema } from './schemas/monitor-event.js'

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

export function createOpenApiDocument() {
  const schemas = {
    MonitorEvent: componentSchema(MonitorEventSchema),
    EventBatch: componentSchema(EventBatchSchema),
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
                  schema: {
                    type: 'object',
                    required: ['status', 'timestamp'],
                    properties: {
                      status: { type: 'string', enum: ['ok', 'degraded'] },
                      timestamp: { type: 'string', format: 'date-time' },
                    },
                    additionalProperties: false,
                  },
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
            '202': response('Events accepted', {
              type: 'object',
              required: ['accepted'],
              properties: { accepted: { type: 'integer', minimum: 1 } },
              additionalProperties: false,
            }),
            '400': response('Invalid, oversized, or privacy-sensitive input'),
            '413': response('Request body exceeds the configured limit'),
            '429': response('Ingestion request rate limit exceeded'),
          },
        },
        get: {
          operationId: 'queryEvents',
          summary: 'Query accepted telemetry events',
          description:
            'Requires an independent MONITOR_QUERY_TOKEN bearer credential. from/to are UTC dates and span at most 31 days.',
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
            '200': response('Events returned newest first', {
              type: 'object',
              required: ['events', 'hasMore'],
              properties: {
                events: { type: 'array', items: { $ref: '#/components/schemas/MonitorEvent' } },
                hasMore: { type: 'boolean' },
              },
              additionalProperties: false,
            }),
            '400': response('Invalid query or date range'),
            '401': response('Query bearer token required or invalid'),
          },
        },
      },
    },
    components: {
      securitySchemes: {
        MonitorQueryToken: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'independent query token',
        },
      },
      schemas,
    },
  }
}
