import { z } from 'zod'
import {
  EVENT_CATEGORIES,
  MAX_BATCH_EVENTS,
  MAX_CUSTOM_KEY_LENGTH,
  MAX_CUSTOM_PROPERTIES,
  MAX_CUSTOM_VALUE_LENGTH,
  MAX_EVENT_BYTES,
} from './constants.js'

const boundedString = (max: number) => z.string().min(1).max(max)
const customPropertiesSchema = z
  .record(
    z.string().min(1).max(MAX_CUSTOM_KEY_LENGTH),
    z.union([z.string().max(MAX_CUSTOM_VALUE_LENGTH), z.number().finite(), z.boolean(), z.null()]),
  )
  .refine(
    (properties) =>
      Object.keys(properties).length <= MAX_CUSTOM_PROPERTIES &&
      Object.keys(properties).every((key) => !FORBIDDEN_KEY.test(key)),
    'Custom properties contain a restricted key or exceed the field limit',
  )
const pagePathSchema = z
  .string()
  .min(1)
  .max(2048)
  .refine(
    (value) => value.startsWith('/') && !/[?#]/.test(value),
    'Page path must not include query or fragment data',
  )
const originSchema = z
  .string()
  .max(512)
  .refine((value) => {
    try {
      return new URL(value).origin === value
    } catch {
      return false
    }
  })

export const MonitorEventSchema = z
  .object({
    id: boundedString(128),
    category: z.enum(EVENT_CATEGORIES),
    app: boundedString(128),
    environment: boundedString(64),
    timestamp: z.iso.datetime().max(40),
    page: z
      .object({
        title: z.string().max(512).optional(),
        path: pagePathSchema.optional(),
        routeName: z.string().max(256).optional(),
        referrerOrigin: originSchema.optional(),
      })
      .strict()
      .optional(),
    durationMs: z.number().finite().min(0).max(86_400_000).optional(),
    statusCode: z.number().int().min(100).max(599).optional(),
    success: z.boolean().optional(),
    method: z
      .string()
      .regex(/^[A-Z]{1,16}$/)
      .optional(),
    metric: z
      .object({
        name: boundedString(128),
        value: z.number().finite().min(-1_000_000_000).max(1_000_000_000),
        unit: boundedString(32),
      })
      .strict()
      .optional(),
    error: z
      .object({
        name: boundedString(256),
        message: boundedString(2048),
      })
      .strict()
      .optional(),
    custom: z
      .object({
        name: boundedString(128),
        properties: customPropertiesSchema.optional(),
      })
      .strict()
      .optional(),
  })
  .strict()
  .superRefine((event, context) => {
    const serialized = JSON.stringify(event)
    if (Buffer.byteLength(serialized, 'utf8') > MAX_EVENT_BYTES) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Event exceeds ${MAX_EVENT_BYTES} bytes`,
      })
    }
    if (
      (event.custom && FORBIDDEN_KEY.test(event.custom.name)) ||
      (event.metric && FORBIDDEN_KEY.test(event.metric.name))
    ) {
      context.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Sensitive field names are not accepted',
      })
    }
  })

export const EventBatchSchema = z
  .object({
    events: z.array(MonitorEventSchema).min(1).max(MAX_BATCH_EVENTS),
  })
  .strict()

export type MonitorEvent = z.infer<typeof MonitorEventSchema>

const FORBIDDEN_KEY =
  /(?:auth|authorization|bearer|body|cookie|credential|csrf|password|passwd|secret|session|token|user[\W_]*id|userid|api[\W_]*key|client[\W_]*secret|payload)/i
const SENSITIVE_VALUE =
  /(?:\bBearer\s+\S+|:\/\/[^/\s:@]+:[^/\s@]+@|(?:password|passwd|token|secret|cookie|session(?:[\W_]*id)?|user[\W_]*id|api[\W_]*key|client[\W_]*secret)\s*[:=]\s*["']?[^,\s;"']+)/i

export function containsSensitiveContent(value: unknown): boolean {
  if (typeof value === 'string') return SENSITIVE_VALUE.test(value)
  if (Array.isArray(value)) return value.some(containsSensitiveContent)
  if (value !== null && typeof value === 'object') {
    return Object.entries(value).some(
      ([key, child]) => FORBIDDEN_KEY.test(key) || containsSensitiveContent(child),
    )
  }
  return false
}

export function sanitizeEvent(event: MonitorEvent): MonitorEvent {
  if (containsSensitiveContent(event)) {
    throw new Error('Sensitive fields or values are not accepted')
  }
  return event
}
