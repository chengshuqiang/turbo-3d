import type { MonitorPage } from '../types/event.js'
import type { RouterLocationLike } from '../types/options.js'

/** 从路由对象提取不带查询串与 hash 的路径。 */
export function routePath(location: RouterLocationLike | undefined): string | undefined {
  if (!location) return undefined
  const path = typeof location.path === 'string' ? location.path : location.fullPath
  if (typeof path !== 'string') return undefined
  try {
    return new URL(path, 'https://monitor.invalid').pathname
  } catch {
    return path.split(/[?#]/, 1)[0]
  }
}

export function routeName(location: RouterLocationLike | undefined): string | undefined {
  return typeof location?.name === 'string' ? location.name : undefined
}

/** 页面名称优先级：路由名 > 文档标题 > 路径。 */
export function resolvePageName(page: MonitorPage): string | undefined {
  return page.routeName ?? page.title ?? page.path
}
