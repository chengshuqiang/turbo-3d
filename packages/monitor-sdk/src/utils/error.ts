import { MAX_ERROR_NAME_LENGTH } from '../constants.ts'
import type { MonitorError } from '../types/event.ts'
import { sanitizeStack, sanitizeText } from './privacy.ts'

/** 把任意抛出物归一化为可上报的错误信息。 */
export function describeError(error: unknown): MonitorError {
  if (error instanceof Error) {
    const details: MonitorError = {
      name: sanitizeText(error.name || 'Error', MAX_ERROR_NAME_LENGTH) || 'Error',
      message: sanitizeText(error.message),
    }
    const stack = sanitizeStack(error.stack)
    if (stack) details.stack = stack
    return details
  }
  return { name: 'Error', message: 'An unhandled error occurred' }
}

/**
 * React 错误边界专用：把组件栈并入 `stack`，供大屏按调用链定位。
 * SDK 不依赖 React 运行时，边界组件由业务侧实现后把参数透传进来。
 */
export function describeReactError(error: unknown, componentStack?: string): MonitorError {
  const details = describeError(error)
  if (!componentStack) return details
  const stack = details.stack ? `${details.stack}\n${componentStack}` : componentStack
  const sanitized = sanitizeStack(stack)
  const merged: MonitorError = { ...details }
  if (sanitized) merged.stack = sanitized
  return merged
}
