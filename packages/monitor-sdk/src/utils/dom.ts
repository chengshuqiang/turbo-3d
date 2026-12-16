import type { Cleanup } from '../types/runtime.js'

const noop: Cleanup = () => {}

/** 安全挂载监听器，返回可重复调用的卸载函数。 */
export function addListener(
  target: EventTarget | undefined,
  type: string,
  listener: EventListener,
  options?: AddEventListenerOptions | boolean,
): Cleanup {
  if (!target || typeof target.addEventListener !== 'function') return noop
  try {
    target.addEventListener(type, listener, options)
    return () => {
      try {
        target.removeEventListener(type, listener, options)
      } catch {
        // 卸载阶段不能中断应用本身的生命周期。
      }
    }
  } catch {
    return noop
  }
}

export { noop }
