import {
  MAX_ERROR_NAME_LENGTH,
  MAX_METHOD_LENGTH,
  MAX_METRIC_NAME_LENGTH,
  MAX_METRIC_UNIT_LENGTH,
  MAX_RELEASE_LENGTH,
  MAX_SESSION_ID_LENGTH,
  MAX_TRACE_ID_LENGTH,
} from '../constants.ts'
import type { MonitorError, MonitorEvent, TrackEvent } from '../types/event.ts'
import type { EventFactoryContext, EventRuntimeContext } from '../types/runtime.ts'
import type { PageSessionView } from '../types/session.ts'
import { createEventId } from '../utils/id.ts'
import {
  sanitizeCustom,
  sanitizeLinkId,
  sanitizePage,
  sanitizeStack,
  sanitizeText,
} from '../utils/privacy.ts'
import { clampDuration } from '../utils/time.ts'

/** 把业务入参转换为可上报事件，所有可变文本在这里完成清洗。 */
export function createEvent(
  input: TrackEvent,
  context: EventFactoryContext,
  session?: PageSessionView,
  runtime: EventRuntimeContext = {},
): MonitorEvent {
  const event: MonitorEvent = {
    id: createEventId(),
    category: input.category,
    source: context.source,
    app: context.appName,
    environment: context.environment,
    timestamp: new Date().toISOString(),
  }
  if (context.appId) event.appId = context.appId
  if (context.device) event.device = context.device
  const release = sanitizeText(context.release, MAX_RELEASE_LENGTH)
  if (release) event.release = release
  const sessionId = sanitizeLinkId(runtime.sessionId, MAX_SESSION_ID_LENGTH)
  if (sessionId) event.sessionId = sessionId
  const traceId = sanitizeLinkId(runtime.traceId, MAX_TRACE_ID_LENGTH)
  if (traceId) event.traceId = traceId

  const page = sanitizePage(input.page, session)
  const custom = sanitizeCustom(input.custom)
  if (page) event.page = page
  if (typeof input.durationMs === 'number' && Number.isFinite(input.durationMs)) {
    event.durationMs = clampDuration(input.durationMs)
  }
  if (typeof input.statusCode === 'number' && Number.isFinite(input.statusCode)) {
    event.statusCode = Math.max(0, Math.floor(input.statusCode))
  }
  if (typeof input.success === 'boolean') event.success = input.success
  if (typeof input.method === 'string') {
    const method = input.method
      .replace(/[^a-z]/gi, '')
      .toUpperCase()
      .slice(0, MAX_METHOD_LENGTH)
    if (method) event.method = method
  }
  if (input.metric && Number.isFinite(input.metric.value)) {
    event.metric = {
      name: sanitizeText(input.metric.name, MAX_METRIC_NAME_LENGTH) || 'unknown',
      value: input.metric.value,
      unit: sanitizeText(input.metric.unit, MAX_METRIC_UNIT_LENGTH) || 'ms',
    }
  }
  if (input.error) {
    const error: MonitorError = {
      name: sanitizeText(input.error.name, MAX_ERROR_NAME_LENGTH) || 'Error',
      message: sanitizeText(input.error.message),
    }
    const stack = sanitizeStack(input.error.stack)
    if (stack) error.stack = stack
    event.error = error
  }
  if (custom) event.custom = custom
  return event
}
