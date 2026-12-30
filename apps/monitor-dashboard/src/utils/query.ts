import dayjs from 'dayjs'
import type { DateRange, MonitorQueryRange } from '@/types'

/** 日期范围选择器的值 → monitor-api 需要的 UTC 日期闭区间。 */
export function toQueryRange([start, end]: DateRange): MonitorQueryRange {
  return { from: start.format('YYYY-MM-DD'), to: end.format('YYYY-MM-DD') }
}

/** 默认区间：最近 N 天（含今天）。 */
export function resolveDefaultRange(days: number): DateRange {
  const today = dayjs()
  return [today.subtract(days - 1, 'day'), today]
}

/** 区间跨度天数，用于趋势图按天分桶。 */
export function countRangeDays(range: MonitorQueryRange): number {
  const from = dayjs(range.from)
  const to = dayjs(range.to)
  return Math.max(1, to.diff(from, 'day') + 1)
}

/** 环比上期：与当前区间等长、紧邻其前的区间。 */
export function resolvePreviousRange([start, end]: DateRange): DateRange {
  const span = Math.max(1, end.diff(start, 'day') + 1)
  const previousEnd = start.subtract(1, 'day')
  return [previousEnd.subtract(span - 1, 'day'), previousEnd]
}
