import { ERROR_DEDUPE_STORAGE_KEY, MAX_ERROR_DEDUPE_ENTRIES } from '../constants.ts'
import type { StorageLike } from '../types/options.ts'

/**
 * 会话级错误去重：以 errorId 为键记录已上报的错误。
 *
 * 默认落在 sessionStorage：同一标签页会话内重复错误只上报一次，
 * 关闭标签页（新会话）后存储清空，同一错误会在新会话重新上报。
 * 存储不可用时退化为进程内去重，至少保证当前页面不重复上报。
 */
export class SessionErrorDeduplicator {
  private readonly seenIds: string[]
  private readonly index: Set<string>
  private readonly storage: StorageLike | undefined

  constructor(dependencies: { storage?: StorageLike | undefined } = {}) {
    this.storage = dependencies.storage
    this.seenIds = this.read()
    this.index = new Set(this.seenIds)
  }

  shouldReport(errorId: string): boolean {
    if (this.index.has(errorId)) {
      return false
    }
    this.index.add(errorId)
    this.seenIds.push(errorId)
    while (this.seenIds.length > MAX_ERROR_DEDUPE_ENTRIES) {
      const removed = this.seenIds.shift()
      if (removed !== undefined) {
        this.index.delete(removed)
      }
    }
    this.persist()
    return true
  }

  private read(): string[] {
    if (!this.storage) return []
    try {
      const raw = this.storage.getItem(ERROR_DEDUPE_STORAGE_KEY)
      if (!raw) return []
      const parsed: unknown = JSON.parse(raw)
      if (!Array.isArray(parsed)) return []
      return parsed.filter((item): item is string => typeof item === 'string')
    } catch {
      return []
    }
  }

  private persist(): void {
    if (!this.storage) return
    try {
      this.storage.setItem(ERROR_DEDUPE_STORAGE_KEY, JSON.stringify(this.seenIds))
    } catch {
      // 隐私模式或存储已满时放弃持久化，内存去重仍然生效。
    }
  }
}
