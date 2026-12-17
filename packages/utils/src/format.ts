import {
  DEFAULT_LOCALE,
  DURATION_DECIMAL_PLACES,
  EMPTY_TEXT,
  MINUTE_MS,
  PERCENT_DECIMAL_PLACES,
  SECOND_MS,
} from './constants.ts'

/** 时长展示：毫秒 → 自适应单位文本（ms / s / min）。 */
export function formatDuration(ms?: number): string {
  if (typeof ms !== 'number' || !Number.isFinite(ms)) return EMPTY_TEXT
  if (ms < SECOND_MS) return `${Math.round(ms)} ms`
  if (ms < MINUTE_MS) return `${(ms / SECOND_MS).toFixed(DURATION_DECIMAL_PLACES)} s`
  return `${(ms / MINUTE_MS).toFixed(DURATION_DECIMAL_PLACES)} min`
}

/** 数字千分位展示，便于大屏阅读。 */
export function formatCount(value: number, locale: string = DEFAULT_LOCALE): string {
  return value.toLocaleString(locale)
}

/** 0~1 的比率 → 百分比文本。 */
export function formatPercent(value: number): string {
  return `${(value * 100).toFixed(PERCENT_DECIMAL_PLACES)}%`
}
