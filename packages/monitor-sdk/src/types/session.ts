/** 页面会话快照，用于填充 page 类事件。 */
export interface PageSessionView {
  name?: string
  enteredAt: string
  leftAt?: string
  refreshAt?: string
  refreshCount: number
  durationMs: number
}

/** 卸载时写入 sessionStorage 的标记，用于下次加载判定刷新。 */
export interface PageSessionMarker {
  leftAt: number
  refreshCount: number
  name?: string
}

export interface PageSessionStartOptions {
  refreshAt?: number
  refreshCount?: number
}
