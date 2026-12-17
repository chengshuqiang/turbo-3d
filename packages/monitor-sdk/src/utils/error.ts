import { MAX_ERROR_NAME_LENGTH } from '../constants.ts'
import type { MonitorError } from '../types/event.ts'
import { sanitizeText } from './privacy.ts'

/** 把任意抛出物归一化为可上报的错误信息。 */
export function describeError(error: unknown): MonitorError {
  if (error instanceof Error) {
    return {
      name: sanitizeText(error.name || 'Error', MAX_ERROR_NAME_LENGTH) || 'Error',
      message: sanitizeText(error.message),
    }
  }
  return { name: 'Error', message: 'An unhandled error occurred' }
}
