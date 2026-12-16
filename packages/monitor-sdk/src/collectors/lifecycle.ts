import type { Cleanup } from '../utils/dom.js'
import { addListener, noop } from '../utils/dom.js'

export interface PageLifecycleHooks {
  leave(): void
  resume(): void
}

/** 页面卸载 / bfcache 恢复监听。 */
export function collectPageLifecycle(hooks: PageLifecycleHooks): Cleanup {
  if (typeof window === 'undefined') return noop
  const leave = () => hooks.leave()
  const cleanups = [
    addListener(window, 'pagehide', leave),
    addListener(window, 'beforeunload', leave),
    addListener(window, 'pageshow', ((event: PageTransitionEvent) => {
      if (!event.persisted) return
      hooks.resume()
    }) as EventListener),
  ]
  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}
