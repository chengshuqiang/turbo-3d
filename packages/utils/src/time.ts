import { DAY_MS, DEFAULT_LOCALE, EMPTY_TEXT, UTC_DATE_PATTERN } from './constants.js'
import type { DateTimeFormatOptions } from './types/index.js'

/** 把字符串 / 时间戳 / Date 统一成 Date；空值与非法值返回 null。 */
export function toDate(value: string | number | Date | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null
  const date = value instanceof Date ? value : new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}

/** UTC 日期分片 `YYYY-MM-DD`；日志与数据目录都按它命名。 */
export function utcDate(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

/** 严格校验 `YYYY-MM-DD`，并确认是真实存在的 UTC 日期。 */
export function isValidDate(value: string): boolean {
  if (!UTC_DATE_PATTERN.test(value)) return false
  const parsed = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && utcDate(parsed) === value
}

/** 以 UTC 天为单位偏移日期字符串，例如 `dateOffset('2026-01-31', 1)`。 */
export function dateOffset(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00.000Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return utcDate(result)
}

/** 闭区间天数：`2026-01-01 ~ 2026-01-01` 为 1 天。 */
export function daySpan(from: string, to: string): number {
  const span = Date.parse(`${to}T00:00:00.000Z`) - Date.parse(`${from}T00:00:00.000Z`)
  return Math.floor(span / DAY_MS) + 1
}

/** 本地化「日期 + 时间」文本；缺失或非法值返回占位符。 */
export function formatDateTime(
  value: string | number | Date | null | undefined,
  options: DateTimeFormatOptions = {},
): string {
  const { locale = DEFAULT_LOCALE, fallback = EMPTY_TEXT, withSeconds = false } = options
  const date = toDate(value)
  if (!date) return fallback
  return new Intl.DateTimeFormat(locale, {
    dateStyle: 'short',
    timeStyle: withSeconds ? 'medium' : 'short',
    hour12: false,
  }).format(date)
}
