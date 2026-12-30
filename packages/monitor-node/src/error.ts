import type { MonitorError } from '@3d-studio/shared'
import {
  MAX_ERROR_NAME_LENGTH,
  MAX_ERROR_STACK_LENGTH,
  MAX_ROUTE_LENGTH,
  MAX_TEXT_LENGTH,
} from './constants.ts'

/** 把任意抛出物归一化为可上报错误，并裁剪堆栈长度。 */
export function describeNodeError(error: unknown): MonitorError {
  if (error instanceof Error) {
    const details: MonitorError = {
      name: (error.name || 'Error').slice(0, MAX_ERROR_NAME_LENGTH),
      message: (error.message || 'Unknown error').slice(0, MAX_TEXT_LENGTH),
    }
    if (error.stack) details.stack = error.stack.slice(0, MAX_ERROR_STACK_LENGTH)
    return details
  }
  return { name: 'Error', message: 'An unhandled error occurred' }
}

/** 请求路径归一化：去掉查询串，保证 `page.path` 满足 `^/` 的契约约束。 */
export function normalizeRoute(request: {
  route?: { path?: string }
  baseUrl?: string
  path?: string
  originalUrl?: string
  url?: string
}): string | undefined {
  const routePath = request.route?.path
  if (routePath) {
    const full = `${request.baseUrl ?? ''}${routePath}`
    return full.startsWith('/') ? full.slice(0, MAX_ROUTE_LENGTH) : undefined
  }
  const raw = request.path ?? request.originalUrl ?? request.url
  if (!raw) return undefined
  const pathname = raw.split('?')[0] ?? ''
  return pathname.startsWith('/') ? pathname.slice(0, MAX_ROUTE_LENGTH) : undefined
}
