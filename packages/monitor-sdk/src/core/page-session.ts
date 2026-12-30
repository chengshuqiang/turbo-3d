import { PAGE_SESSION_STORAGE_KEY, REFRESH_DETECTION_WINDOW_MS } from '../constants.ts'
import type { MonitorPage } from '../types/event.ts'
import type { StorageLike } from '../types/options.ts'
import type { PageSessionDependencies } from '../types/runtime.ts'
import type {
  PageSessionMarker,
  PageSessionStartOptions,
  PageSessionView,
} from '../types/session.ts'
import { resolvePageName } from '../utils/route.ts'
import { createEventId } from '../utils/id.ts'
import { nowMs, toIsoString } from '../utils/time.ts'

/**
 * 页面会话：记录页面名称、进入 / 离开时间、刷新时间与刷新次数。
 * 刷新判定依赖卸载时写入 sessionStorage 的标记，下次加载在窗口期内命中即视为刷新。
 */
export class PageSession {
  private enteredAt = 0
  private leftAt: number | undefined
  private refreshAt: number | undefined
  private refreshCount = 0
  private page: MonitorPage = {}
  private pendingMarker: PageSessionMarker | undefined
  private currentTraceId = ''
  private readonly now: () => number
  private readonly storage: StorageLike | undefined

  constructor(dependencies: PageSessionDependencies = {}) {
    this.now = dependencies.now ?? nowMs
    this.storage = dependencies.storage
    this.pendingMarker = this.readMarker()
  }

  get active(): boolean {
    return this.enteredAt > 0 && this.leftAt === undefined
  }

  get refreshTotal(): number {
    return this.refreshCount
  }

  /** 当前页面的链路标识：每次进入页面重新生成，用于把同一页面的所有事件串起来。 */
  get traceId(): string {
    return this.currentTraceId
  }

  enter(page: MonitorPage, options: PageSessionStartOptions = {}): void {
    this.page = page
    this.enteredAt = this.now()
    this.leftAt = undefined
    this.refreshAt = options.refreshAt
    this.refreshCount = options.refreshCount ?? 0
    this.currentTraceId = createEventId()
  }

  /** 首次进入：命中上次卸载写入的标记时记录刷新时间并累加刷新次数。 */
  enterAfterReload(page: MonitorPage): boolean {
    const marker = this.pendingMarker
    this.pendingMarker = undefined
    this.clearMarker()
    if (!marker) {
      this.enter(page)
      return false
    }
    const now = this.now()
    const elapsed = now - marker.leftAt
    const samePage = !marker.name || !resolvePageName(page) || marker.name === resolvePageName(page)
    if (elapsed < 0 || elapsed > REFRESH_DETECTION_WINDOW_MS || !samePage) {
      this.enter(page)
      return false
    }
    this.enter(page, { refreshAt: now, refreshCount: marker.refreshCount + 1 })
    return true
  }

  /**
   * 标记离开；`persist` 为真时写入刷新判定标记（仅真实卸载需要）。
   * 路由切换只是切分页面会话，不应影响刷新判定。重复调用返回 undefined。
   */
  leave(persist = true): PageSessionView | undefined {
    if (this.enteredAt === 0 || this.leftAt !== undefined) return undefined
    this.leftAt = this.now()
    if (persist) this.persist()
    return this.view()
  }

  /** bfcache 恢复：撤销离开状态，保留原始进入时间。 */
  resume(): void {
    this.leftAt = undefined
  }

  persist(): void {
    if (!this.storage) return
    const marker: PageSessionMarker = {
      leftAt: this.leftAt ?? this.now(),
      refreshCount: this.refreshCount,
    }
    const name = this.page.name ?? resolvePageName(this.page)
    if (name) marker.name = name
    try {
      this.storage.setItem(PAGE_SESSION_STORAGE_KEY, JSON.stringify(marker))
    } catch {
      // 隐私模式或存储已满时放弃刷新判定，不影响页面。
    }
  }

  view(): PageSessionView {
    const enteredAt = this.enteredAt > 0 ? this.enteredAt : this.now()
    const endedAt = this.leftAt ?? this.now()
    const view: PageSessionView = {
      enteredAt: toIsoString(enteredAt),
      refreshCount: this.refreshCount,
      durationMs: Math.max(0, Math.round(endedAt - enteredAt)),
    }
    const name = this.page.name ?? resolvePageName(this.page)
    if (name) view.name = name
    if (this.leftAt !== undefined) view.leftAt = toIsoString(this.leftAt)
    if (this.refreshAt !== undefined) view.refreshAt = toIsoString(this.refreshAt)
    return view
  }

  private readMarker(): PageSessionMarker | undefined {
    if (!this.storage) return undefined
    try {
      const raw = this.storage.getItem(PAGE_SESSION_STORAGE_KEY)
      if (!raw) return undefined
      const parsed: unknown = JSON.parse(raw)
      if (parsed === null || typeof parsed !== 'object') return undefined
      const { leftAt, refreshCount, name } = parsed as Partial<PageSessionMarker>
      if (typeof leftAt !== 'number' || !Number.isFinite(leftAt)) return undefined
      if (typeof refreshCount !== 'number' || !Number.isFinite(refreshCount) || refreshCount < 0) {
        return undefined
      }
      const marker: PageSessionMarker = { leftAt, refreshCount: Math.floor(refreshCount) }
      if (typeof name === 'string' && name) marker.name = name
      return marker
    } catch {
      return undefined
    }
  }

  private clearMarker(): void {
    try {
      this.storage?.removeItem(PAGE_SESSION_STORAGE_KEY)
    } catch {
      // 标记清理失败不影响采集。
    }
  }
}
