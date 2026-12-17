import { MAX_ERROR_NAME_LENGTH } from '../constants.ts'
import type { VueAppAdapter, VueErrorHandler } from '../types/options.ts'
import type { Cleanup, ErrorEventSink } from '../types/runtime.ts'
import { addListener, noop } from '../utils/dom.ts'
import { describeError } from '../utils/error.ts'
import { sanitizeText } from '../utils/privacy.ts'

/**
 * 浏览器错误分类：
 * - 有 error 或 message 的 window.error → js-error
 * - 无 error / message 的 window.error → resource-error（资源加载失败）
 * - unhandledrejection → js-error
 */
export function collectBrowserErrors(sink: ErrorEventSink): Cleanup {
  if (typeof window === 'undefined') return noop
  const cleanups = [
    addListener(
      window,
      'error',
      ((event: ErrorEvent) => {
        if (event.error || event.message) {
          sink.reportError({
            category: 'js-error',
            error: event.error
              ? describeError(event.error)
              : { name: 'Error', message: sanitizeText(event.message) },
          })
          return
        }
        sink.reportError({
          category: 'resource-error',
          error: { name: 'ResourceError', message: 'A resource failed to load' },
        })
      }) as EventListener,
      true,
    ),
    addListener(window, 'unhandledrejection', ((event: PromiseRejectionEvent) => {
      sink.reportError({ category: 'js-error', error: describeError(event.reason) })
    }) as EventListener),
  ]
  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}

/** Vue 全局错误处理：包装后透传原有 handler。 */
export function collectVueErrors(app: VueAppAdapter, sink: ErrorEventSink): Cleanup {
  const config = app?.config
  if (!config || typeof config !== 'object') return noop
  const previous = config.errorHandler
  const wrapper: VueErrorHandler = (error, instance, info) => {
    const details = describeError(error)
    sink.reportError({
      category: 'js-error',
      error: {
        ...details,
        message: `${details.message}${info ? ` (${sanitizeText(info, MAX_ERROR_NAME_LENGTH)})` : ''}`,
      },
    })
    previous?.(error, instance, info)
  }
  config.errorHandler = wrapper
  return () => {
    if (config.errorHandler !== wrapper) return
    if (previous === undefined) delete config.errorHandler
    else config.errorHandler = previous
  }
}
