import { collectBrowserErrors, collectVueErrors } from '../collectors/errors.ts'
import type { VueAppAdapter } from '../types/options.ts'
import type { MonitorPlugin } from '../types/plugin.ts'

/**
 * 错误插件：JS 错误、Promise 拒绝与资源错误。
 * 统一走内核 `reportError`：生成 errorId 并做会话级去重，命中即立即上报。
 */
export function createBrowserErrorPlugin(): MonitorPlugin {
  return {
    name: 'browser-error',
    install(kernel) {
      return collectBrowserErrors(kernel)
    },
  }
}

/** Vue 错误插件：包装 app.config.errorHandler，透传原有处理逻辑。 */
export function createVueErrorPlugin(app: VueAppAdapter): MonitorPlugin {
  return {
    name: 'vue-error',
    install(kernel) {
      return collectVueErrors(app, kernel)
    },
  }
}
