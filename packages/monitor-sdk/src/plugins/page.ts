import { collectPageLifecycle } from '../collectors/lifecycle.ts'
import { collectRouter } from '../collectors/router.ts'
import type { MonitorPlugin } from '../types/plugin.ts'

/**
 * 页面插件：页面卸载 / bfcache 恢复与路由切换，负责切分 PV 会话。
 * 页面数据由内核立即上报，插件只负责把浏览器事件接到内核。
 */
export function createPagePlugin(): MonitorPlugin {
  return {
    name: 'page',
    install(kernel) {
      const cleanups = [
        collectPageLifecycle({
          leave: () => kernel.leave(),
          resume: () => kernel.resume(),
        }),
        collectRouter(kernel.options.router, {
          change: (to, from) => kernel.routeChange(to, from),
        }),
      ]
      return () => {
        for (const cleanup of cleanups) cleanup()
      }
    },
  }
}
