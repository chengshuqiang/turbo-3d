import { collectNetwork } from '../collectors/network.ts'
import type { EventSink } from '../types/runtime.ts'
import type { MonitorPlugin } from '../types/plugin.ts'

/**
 * 接口插件：采集 fetch / XMLHttpRequest 耗时。
 *
 * 接口数据先在本地暂存，攒够 `apiBatchSize` 条触发一次上报；
 * 页面可见性变化与关闭前由内核统一 flush，避免数据滞留。
 */
export function createApiPlugin(): MonitorPlugin {
  return {
    name: 'api',
    install(kernel) {
      let pending = 0
      const sink: EventSink = {
        track(input) {
          kernel.report(input, 'batch')
          pending += 1
          if (pending >= kernel.options.apiBatchSize) {
            pending = 0
            void kernel.flush()
          }
        },
      }
      return collectNetwork({ sink, XMLHttpRequest: kernel.options.XMLHttpRequest })
    },
  }
}
