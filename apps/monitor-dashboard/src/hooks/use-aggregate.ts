import { useEffect, useState } from 'react'
import { queryAggregate } from '@/api/monitor-client'
import type {
  AggregateDataResult,
  DataStatus,
  MonitorAggregateResult,
  MonitorClientConfig,
  MonitorQueryRange,
} from '@/types'

/** 聚合数据流：趋势与多维分布走 monitor-api 的 `/aggregate`，失败不影响原始事件视图。 */
export function useAggregate(
  config: MonitorClientConfig | null,
  range: MonitorQueryRange,
  reloadToken: number,
): AggregateDataResult {
  const [status, setStatus] = useState<DataStatus>('idle')
  const [error, setError] = useState<string>()
  const [aggregate, setAggregate] = useState<MonitorAggregateResult>()

  useEffect(() => {
    if (!config) return
    let active = true
    setStatus('loading')
    void queryAggregate(config, range)
      .then((result) => {
        if (!active) return
        setAggregate(result)
        setStatus('success')
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof Error ? cause.message : '聚合查询失败')
        setStatus('error')
      })
    return () => {
      active = false
    }
  }, [config, range, reloadToken])

  return { status, error, aggregate }
}
