import type { ComparisonRow, MonitorAggregateResult } from '@/types'

interface CompareSource {
  key: string
  label: string
  pick: (aggregate: MonitorAggregateResult) => number
}

/** 参与环比的核心指标口径。 */
const COMPARE_SOURCES: readonly CompareSource[] = [
  { key: 'events', label: '事件总量', pick: (aggregate) => aggregate.totalEvents },
  {
    key: 'errors',
    label: '错误量',
    pick: (aggregate) => aggregate.trend.reduce((total, point) => total + point.errors, 0),
  },
  {
    key: 'api-failures',
    label: '接口失败量',
    pick: (aggregate) => aggregate.trend.reduce((total, point) => total + point.apiFailures, 0),
  },
]

/** 变化幅度文案：上期为 0 时只描述绝对增量，避免除零。 */
function formatDelta(
  current: number,
  previous: number,
): { deltaText: string; trend: ComparisonRow['trend'] } {
  const diff = current - previous
  if (diff === 0) return { deltaText: '持平', trend: 'flat' }
  const direction = diff > 0 ? '+' : ''
  if (previous === 0) return { deltaText: `${direction}${diff}`, trend: diff > 0 ? 'up' : 'down' }
  const percent = ((diff / previous) * 100).toFixed(1)
  return { deltaText: `${direction}${percent}%`, trend: diff > 0 ? 'up' : 'down' }
}

/** 环比结果：本期与上期都取服务端聚合，口径完全一致。 */
export function buildComparison(
  current: MonitorAggregateResult | undefined,
  previous: MonitorAggregateResult | undefined,
): ComparisonRow[] {
  if (!current || !previous) return []
  return COMPARE_SOURCES.map((source) => {
    const currentValue = source.pick(current)
    const previousValue = source.pick(previous)
    const { deltaText, trend } = formatDelta(currentValue, previousValue)
    return {
      key: source.key,
      label: source.label,
      current: currentValue,
      previous: previousValue,
      deltaText,
      trend,
    }
  })
}
