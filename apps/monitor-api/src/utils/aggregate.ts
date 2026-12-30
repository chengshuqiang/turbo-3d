import { MAX_AGGREGATE_GROUPS } from '@/constants'
import type { MonitorAggregateCount } from '@/types/domain'

/** 计数累加：聚合时统一入口，避免每处都写 `map.get() ?? 0`。 */
export function increment(counts: Map<string, number>, key: string): void {
  counts.set(key, (counts.get(key) ?? 0) + 1)
}

/** 计数映射 → 降序排行榜，只保留前 N 名。 */
export function toCounts(
  counts: Map<string, number>,
  limit = MAX_AGGREGATE_GROUPS,
): MonitorAggregateCount[] {
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count)
    .slice(0, limit)
}
