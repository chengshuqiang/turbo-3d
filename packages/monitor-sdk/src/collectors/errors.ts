import { MAX_ERROR_NAME_LENGTH } from '../constants.js'
import type { EventSink } from '../core/context.js'
import type { VueAppAdapter, VueErrorHandler } from '../types/options.js'
import type { Cleanup } from '../utils/dom.js'
import { addListener, noop } from '../utils/dom.js'
import { describeError } from '../utils/error.js'
import { sanitizeText } from '../utils/privacy.js'

/**
 * 浏览器错误分类：
 * - 有 error 或 message 的 window.error → js-error
 * - 无 error / message 的 window.error → resource-error（资源加载失败）
 * - unhandledrejection → js-error
 */
export function collectBrowserErrors(sink: EventSink): Cleanup {
  if (typeof window === 'undefined') return noop
  const cleanups = [
    addListener(
      window,
      'error',
      ((event: ErrorEvent) => {
        if (event.error || event.message) {
          sink.track({
            category: 'js-error',
            error: event.error
              ? describeError(event.error)
              : { name: 'Error', message: sanitizeText(event.message) },
          })
          return
        }
        sink.track({
          category: 'resource-error',
          error: { name: 'ResourceError', message: 'A resource failed to load' },
        })
      }) as EventListener,
      true,
    ),
    addListener(window, 'unhandledrejection', ((event: PromiseRejectionEvent) => {
      sink.track({ category: 'js-error', error: describeError(event.reason) })
    }) as EventListener),
  ]
  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}

/** Vue 全局错误处理：包装后透传原有 handler。 */
export function collectVueErrors(app: VueAppAdapter, sink: EventSink): Cleanup {
  const config = app?.config
  if (!config || typeof config !== 'object') return noop
  const previous = config.errorHandler
  const wrapper: VueErrorHandler = (error, instance, info) => {
    const details = describeError(error)
    sink.track({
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
