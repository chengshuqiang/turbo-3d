import type { MonitorAggregateResult, MonitorClientConfig, MonitorQueryRange } from '@/types'
import { useAggregate } from '@/hooks/use-aggregate'

/** 上期聚合：仅在开启环比时查询，未开启直接返回 undefined，不发请求。 */
export function usePreviousAggregate(
  config: MonitorClientConfig | null,
  range: MonitorQueryRange,
  enabled: boolean,
  reloadToken: number,
): { loading: boolean; aggregate?: MonitorAggregateResult } {
  const { status, aggregate } = useAggregate(enabled ? config : null, range, reloadToken)
  return { loading: enabled && status === 'loading', aggregate: enabled ? aggregate : undefined }
}
