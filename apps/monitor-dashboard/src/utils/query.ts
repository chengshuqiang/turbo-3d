import { DAY_MS, utcDate } from '@3d-studio/utils'
import type { MonitorQueryRange } from '../types'

/** 近 N 天（含今天）的 UTC 日期闭区间，满足 monitor-api 的 31 天上限。 */
export function resolveRange(days: number): MonitorQueryRange {
  const safeDays = Math.max(1, Math.floor(days))
  const to = new Date()
  const from = new Date(to.getTime() - (safeDays - 1) * DAY_MS)
  return { from: utcDate(from), to: utcDate(to) }
}
