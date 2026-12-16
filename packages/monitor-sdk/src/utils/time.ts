/** 统一时间入口，便于测试注入与后续替换时钟。 */
export function nowMs(): number {
  return Date.now()
}

export function toIsoString(value: number): string {
  return new Date(value).toISOString()
}

export function clampDuration(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.round(value))
}
