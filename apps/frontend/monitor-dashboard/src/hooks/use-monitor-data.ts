import { useEffect, useState } from 'react'
import { queryAllCategories } from '@/api/monitor-client'
import type {
  DataStatus,
  MonitorClientConfig,
  MonitorDataResult,
  MonitorQueryRange,
  MonitorSnapshot,
} from '@/types'
import { buildSnapshot } from '@/utils/aggregate'
import { countRangeDays } from '@/utils/query'

/** 原始事件数据流：按分类并发查询 → 聚合。仅使用真实 monitor-api。 */
export function useMonitorData(
  config: MonitorClientConfig | null,
  range: MonitorQueryRange,
  reloadToken: number,
): MonitorDataResult {
  const [status, setStatus] = useState<DataStatus>('idle')
  const [error, setError] = useState<string>()
  const [snapshot, setSnapshot] = useState<MonitorSnapshot>()

  useEffect(() => {
    if (!config) return
    let active = true
    setStatus('loading')
    setError(undefined)
    void queryAllCategories(config, range)
      .then((events) => {
        if (!active) return
        setSnapshot(buildSnapshot(events, countRangeDays(range)))
        setStatus('success')
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof Error ? cause.message : '查询失败')
        setStatus('error')
      })
    return () => {
      active = false
    }
  }, [config, range, reloadToken])

  return { status, error, snapshot }
}
