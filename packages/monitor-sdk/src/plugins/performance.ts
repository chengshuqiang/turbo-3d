import { collectNavigationTiming } from '../collectors/performance.ts'
import type { EventSink } from '../types/runtime.ts'
import type { MonitorPlugin } from '../types/plugin.ts'

/**
 * 性能插件：首屏导航计时在页面加载完成、数据采集完毕后上报。
 * 采集器内部监听 window.load，事件触发时立即上报，不再等批量阈值。
 */
export function createPerformancePlugin(): MonitorPlugin {
  return {
    name: 'performance',
    install(kernel) {
      const sink: EventSink = {
        track: (input) => kernel.report(input, 'immediate'),
      }
      return collectNavigationTiming(sink)
    },
  }
}
