import {
  MAX_ERROR_NAME_LENGTH,
  MAX_METHOD_LENGTH,
  MAX_METRIC_NAME_LENGTH,
  MAX_METRIC_UNIT_LENGTH,
} from '../constants.ts'
import type { MonitorEvent, TrackEvent } from '../types/event.ts'
import type { EventFactoryContext } from '../types/runtime.ts'
import type { PageSessionView } from '../types/session.ts'
import { createEventId } from '../utils/id.ts'
import { sanitizeCustom, sanitizePage, sanitizeText } from '../utils/privacy.ts'
import { clampDuration } from '../utils/time.ts'

/** 把业务入参转换为可上报事件，所有可变文本在这里完成清洗。 */
export function createEvent(
  input: TrackEvent,
  context: EventFactoryContext,
  session?: PageSessionView,
): MonitorEvent {
  const event: MonitorEvent = {
    id: createEventId(),
    category: input.category,
    app: context.appName,
    environment: context.environment,
    timestamp: new Date().toISOString(),
  }
  if (context.appId) event.appId = context.appId
  if (context.device) event.device = context.device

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
    event.error = {
      name: sanitizeText(input.error.name, MAX_ERROR_NAME_LENGTH) || 'Error',
      message: sanitizeText(input.error.message),
    }
  }
  if (custom) event.custom = custom
  return event
}
