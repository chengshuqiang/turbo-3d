import { PERFORMANCE_METRICS } from '../constants.js'
import type { EventSink } from '../core/context.js'
import type { Cleanup } from '../utils/dom.js'
import { addListener, noop } from '../utils/dom.js'

/** 采集首屏导航计时，每个指标只上报一次。 */
export function collectNavigationTiming(sink: EventSink): Cleanup {
  if (typeof performance === 'undefined') return noop
  const captured = new Set<string>()
  const capture = () => {
    try {
      const timing = performance.getEntriesByType('navigation')[0] as
        PerformanceNavigationTiming | undefined
      if (!timing) return
      for (const metric of PERFORMANCE_METRICS) {
        const value = timing[metric.field]
        if (!Number.isFinite(value) || value <= 0 || captured.has(metric.name)) continue
        captured.add(metric.name)
        sink.track({ category: 'performance', metric: { name: metric.name, value, unit: 'ms' } })
      }
    } catch {
      // 不同浏览器的 Performance API 能力有差异，失败时放弃本次采集。
    }
  }
  capture()
  if (typeof document !== 'undefined' && document.readyState !== 'complete') {
    return addListener(window, 'load', capture, { once: true })
  }
  return noop
}
