import { SESSION_ID_LENGTH, SESSION_ID_STORAGE_KEY } from '../constants.ts'
import type { StorageLike } from '../types/options.ts'
import { createEventId } from '../utils/id.ts'

/**
 * 会话 ID：同一标签页会话内稳定（刷新沿用），关闭标签页后重新生成。
 * 存储不可用（隐私模式）时退化为当前页面内存态 ID。
 */
export function resolveSessionId(storage: StorageLike | undefined): string {
  if (!storage) return createSessionId()
  try {
    const existing = storage.getItem(SESSION_ID_STORAGE_KEY)
    if (existing && existing.length <= SESSION_ID_LENGTH) return existing
    const created = createSessionId()
    storage.setItem(SESSION_ID_STORAGE_KEY, created)
    return created
  } catch {
    return createSessionId()
  }
}

function createSessionId(): string {
  return createEventId().slice(0, SESSION_ID_LENGTH)
}
