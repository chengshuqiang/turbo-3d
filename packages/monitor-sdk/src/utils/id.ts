/** 事件 ID：优先安全随机 UUID，降级为时间戳 + 随机串。 */
export function createEventId(): string {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID()
    }
  } catch {
    // 非安全上下文下继续使用降级实现。
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`
}
