import { z } from 'zod'
import {
  DEVICE_FINGERPRINT_PATTERN,
  ERROR_ID_PATTERN,
  EVENT_CATEGORIES,
  MAX_APP_ID_LENGTH,
  MAX_APP_NAME_LENGTH,
  MAX_BATCH_EVENTS,
  MAX_CUSTOM_KEY_LENGTH,
  MAX_CUSTOM_PROPERTIES,
  MAX_CUSTOM_VALUE_LENGTH,
  MAX_DEVICE_COLOR_DEPTH,
  MAX_DEVICE_DIMENSION_TEXT_LENGTH,
  MAX_DEVICE_HARDWARE_CONCURRENCY,
  MAX_DEVICE_LANGUAGE_LENGTH,
  MAX_DEVICE_PIXEL_RATIO,
  MAX_DEVICE_PLATFORM_LENGTH,
  MAX_DEVICE_TIMEZONE_LENGTH,
  MAX_DEVICE_USER_AGENT_LENGTH,
  MAX_DURATION_MS,
  MAX_ENVIRONMENT_LENGTH,
  MAX_ERROR_MESSAGE_LENGTH,
  MAX_ERROR_NAME_LENGTH,
  MAX_EVENT_BYTES,
  MAX_EVENT_ID_LENGTH,
  MAX_METRIC_NAME_LENGTH,
  MAX_METRIC_UNIT_LENGTH,
  MAX_METRIC_VALUE,
  MAX_METHOD_LENGTH,
  MAX_ORIGIN_LENGTH,
  MAX_PAGE_NAME_LENGTH,
  MAX_PAGE_PATH_LENGTH,
  MAX_PAGE_TITLE_LENGTH,
  MAX_REFRESH_COUNT,
  MAX_ROUTE_NAME_LENGTH,
  MAX_TIMESTAMP_LENGTH,
} from '@/constants'
import type { MonitorEvent } from '@/types/domain'

/** 敏感字段名：命中即拒绝写入。 */
const FORBIDDEN_KEY =
  /(?:auth|authorization|bearer|body|cookie|credential|csrf|password|passwd|secret|session|token|user[\W_]*id|userid|api[\W_]*key|client[\W_]*secret|payload)/i
const SENSITIVE_VALUE =
  /(?:\bBearer\s+\S+|:\/\/[^/\s:@]+:[^/\s:@]+@|(?:password|passwd|token|secret|cookie|session(?:[\W_]*id)?|user[\W_]*id|api[\W_]*key|client[\W_]*secret)\s*[:=]\s*["']?[^,\s;"']+)/i

const boundedString = (max: number) => z.string().min(1).max(max)
const pagePathSchema = z
  .string()
  .min(1)
  .max(MAX_PAGE_PATH_LENGTH)
  .refine(
    (value) => value.startsWith('/') && !/[?#]/.test(value),
    'Page path must not include query or fragment data',
  )
const originSchema = z
  .string()
  .max(MAX_ORIGIN_LENGTH)
  .refine((value) => {
    try {
      return new URL(value).origin === value
    } catch {
      return false
    }
  })
const dimensionSchema = z
  .string()
  .max(MAX_DEVICE_DIMENSION_TEXT_LENGTH)
  .regex(/^\d{1,6}x\d{1,6}$/, 'Device dimensions must look like 1920x1080')
const deviceSchema = z
  .object({
    fingerprint: z.string().regex(DEVICE_FINGERPRINT_PATTERN, 'Invalid device fingerprint'),
    userAgent: z.string().min(1).max(MAX_DEVICE_USER_AGENT_LENGTH).optional(),
    platform: z.string().min(1).max(MAX_DEVICE_PLATFORM_LENGTH).optional(),
    language: z.string().min(1).max(MAX_DEVICE_LANGUAGE_LENGTH).optional(),
    timezone: z.string().min(1).max(MAX_DEVICE_TIMEZONE_LENGTH).optional(),
    screen: dimensionSchema.optional(),
    viewport: dimensionSchema.optional(),
    devicePixelRatio: z.number().finite().positive().max(MAX_DEVICE_PIXEL_RATIO).optional(),
    colorDepth: z.number().int().min(1).max(MAX_DEVICE_COLOR_DEPTH).optional(),
    hardwareConcurrency: z.number().int().min(1).max(MAX_DEVICE_HARDWARE_CONCURRENCY).optional(),
    touch: z.boolean(),
  })
  .strict()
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

export const MonitorEventSchema = z
  .object({
    id: boundedString(MAX_EVENT_ID_LENGTH),
    category: z.enum(EVENT_CATEGORIES),
    app: boundedString(MAX_APP_NAME_LENGTH),
    appId: boundedString(MAX_APP_ID_LENGTH).optional(),
    environment: boundedString(MAX_ENVIRONMENT_LENGTH),
    timestamp: z.iso.datetime().max(MAX_TIMESTAMP_LENGTH),
    errorId: z.string().regex(ERROR_ID_PATTERN, 'Invalid error id').optional(),
    device: deviceSchema.optional(),
    page: z
      .object({
        title: z.string().max(MAX_PAGE_TITLE_LENGTH).optional(),
        path: pagePathSchema.optional(),
        routeName: z.string().max(MAX_ROUTE_NAME_LENGTH).optional(),
        referrerOrigin: originSchema.optional(),
        name: z.string().max(MAX_PAGE_NAME_LENGTH).optional(),
        enteredAt: z.iso.datetime().max(MAX_TIMESTAMP_LENGTH).optional(),
        leftAt: z.iso.datetime().max(MAX_TIMESTAMP_LENGTH).optional(),
        refreshAt: z.iso.datetime().max(MAX_TIMESTAMP_LENGTH).optional(),
        refreshCount: z.number().int().min(0).max(MAX_REFRESH_COUNT).optional(),
      })
      .strict()
      .optional(),
    durationMs: z.number().finite().min(0).max(MAX_DURATION_MS).optional(),
    statusCode: z.number().int().min(100).max(599).optional(),
    success: z.boolean().optional(),
    method: z
      .string()
      .regex(new RegExp(`^[A-Z]{1,${MAX_METHOD_LENGTH}}$`))
      .optional(),
    metric: z
      .object({
        name: boundedString(MAX_METRIC_NAME_LENGTH),
        value: z.number().finite().min(-MAX_METRIC_VALUE).max(MAX_METRIC_VALUE),
        unit: boundedString(MAX_METRIC_UNIT_LENGTH),
      })
      .strict()
      .optional(),
    error: z
      .object({
        name: boundedString(MAX_ERROR_NAME_LENGTH),
        message: boundedString(MAX_ERROR_MESSAGE_LENGTH),
      })
      .strict()
      .optional(),
    custom: z
      .object({
        name: boundedString(MAX_METRIC_NAME_LENGTH),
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
