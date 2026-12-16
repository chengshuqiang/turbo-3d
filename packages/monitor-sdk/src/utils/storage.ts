import type { StorageLike } from '../types/options.js'

/** 解析会话标记存储，隐私模式下访问会抛错，统一降级为不可用。 */
export function resolveSessionStorage(custom?: StorageLike): StorageLike | undefined {
  if (custom) return custom
  try {
    if (typeof sessionStorage !== 'undefined') return sessionStorage
  } catch {
    return undefined
  }
  return undefined
}
