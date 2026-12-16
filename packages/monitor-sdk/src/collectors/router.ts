import type { RouterAdapter, RouterLocationLike } from '../types/options.js'
import type { Cleanup } from '../utils/dom.js'
import { noop } from '../utils/dom.js'

export interface RouteChangeHooks {
  change(to: RouterLocationLike, from: RouterLocationLike): void
}

/** 路由切换监听：用于切分页面会话。 */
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
