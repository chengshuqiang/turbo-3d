import type { ReactRouterAdapter, ReactRouterLocation, RouterAdapter } from '../types/options.ts'
import type { Cleanup, RouteChangeHooks } from '../types/runtime.ts'
import { noop } from '../utils/dom.ts'

/** 路由切换监听（Vue Router）：用于切分页面会话。 */
export function collectRouter(router: RouterAdapter | undefined, hooks: RouteChangeHooks): Cleanup {
  if (!router || typeof router.afterEach !== 'function') return noop
  try {
    const remove = router.afterEach((to, from) => hooks.change(to, from))
    if (typeof remove === 'function') return remove
  } catch {
    // 路由插桩是可选能力，失败不影响业务。
  }
  return noop
}

/** React Router 的 location 转成 SDK 通用的路由描述。 */
function toRouteLocation(location: ReactRouterLocation) {
  const search = location.search ?? ''
  const hash = location.hash ?? ''
  return { path: location.pathname, fullPath: `${location.pathname}${search}${hash}` }
}

/**
 * 路由切换监听（React Router）：业务侧注入 subscribe 即可，SDK 不依赖 react-router。
 * 首次订阅回调只用于记录起点（页面进入事件已由内核上报），不算一次路由切换。
 */
export function collectReactRouter(
  router: ReactRouterAdapter | undefined,
  hooks: RouteChangeHooks,
): Cleanup {
  if (!router || typeof router.subscribe !== 'function') return noop
  let previous: ReactRouterLocation | undefined
  try {
    const remove = router.subscribe((location) => {
      if (!previous) {
        previous = location
        return
      }
      const from = toRouteLocation(previous)
      previous = location
      hooks.change(toRouteLocation(location), from)
    })
    return typeof remove === 'function' ? remove : noop
  } catch {
    return noop
  }
}
