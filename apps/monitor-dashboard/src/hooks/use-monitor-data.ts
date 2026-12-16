import { useCallback, useEffect, useMemo, useState } from 'react'
import { queryAllCategories } from '../api/monitor-client'
import { AUTO_REFRESH_MS } from '../constants'
import type { DataStatus, MonitorClientConfig, MonitorQueryRange, MonitorSnapshot } from '../types'
import { buildSnapshot } from '../utils/aggregate'
import { resolveRange } from '../utils/query'

export interface MonitorDataResult {
  status: DataStatus
  error?: string
  snapshot?: MonitorSnapshot
  range: MonitorQueryRange
  reload: () => void
}

/** 大屏数据流：按分类并发查询 → 聚合。仅使用真实 monitor-api。 */
export function useMonitorData(
  config: MonitorClientConfig | null,
  days: number,
  autoRefresh: boolean,
): MonitorDataResult {
  const [status, setStatus] = useState<DataStatus>('idle')
  const [error, setError] = useState<string>()
  const [snapshot, setSnapshot] = useState<MonitorSnapshot>()
  const [reloadToken, setReloadToken] = useState(0)

  const range = useMemo(() => resolveRange(days), [days])
  const reload = useCallback(() => setReloadToken((token) => token + 1), [])

  useEffect(() => {
    if (!config) return
    let active = true
    setStatus('loading')
    setError(undefined)
    void queryAllCategories(config, range)
      .then((events) => {
        if (!active) return
        setSnapshot(buildSnapshot(events, days))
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
  }, [config, range, days, reloadToken])

  useEffect(() => {
    if (!config || !autoRefresh) return
    const timer = setInterval(reload, AUTO_REFRESH_MS)
    return () => clearInterval(timer)
  }, [config, autoRefresh, reload])

  return { status, error, snapshot, range, reload }
}
