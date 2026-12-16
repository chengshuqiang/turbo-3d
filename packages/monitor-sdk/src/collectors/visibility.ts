import type { EventSink } from '../core/context.js'
import type { Cleanup } from '../utils/dom.js'
import { addListener, noop } from '../utils/dom.js'

/** 页面可见性变化：切到后台立即 flush，避免事件滞留。 */
export function collectVisibility(sink: EventSink, flush: () => Promise<void>): Cleanup {
  if (typeof document === 'undefined') return noop
  return addListener(document, 'visibilitychange', () => {
    sink.track({
      category: 'custom',
      custom: {
        name: 'visibility',
        properties: { hidden: document.visibilityState === 'hidden' },
      },
    })
    if (document.visibilityState === 'hidden') void flush()
  })
}
