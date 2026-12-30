import { useCallback, useMemo, useState } from 'react'
import {
  DEFAULT_APP,
  DEFAULT_BASE_URL,
  DEFAULT_DATE_RANGE_DAYS,
  DEFAULT_QUERY_TOKEN,
  DEFAULT_REFRESH_INTERVAL_MS,
} from '@/constants'
import { useMonitorData } from '@/hooks/use-monitor-data'
import { resolveDefaultRange, toQueryRange } from '@/utils/query'
import type { DashboardApi, DateRange, MonitorClientConfig } from '@/types'

/** 首屏配置：只有配置了查询令牌才自动连接，否则展示配置表单。 */
function readInitialConfig(): MonitorClientConfig | null {
  if (!DEFAULT_QUERY_TOKEN || DEFAULT_QUERY_TOKEN.startsWith('replace')) return null
  return { baseUrl: DEFAULT_BASE_URL, token: DEFAULT_QUERY_TOKEN }
}

/**
 * 大屏根状态：配置、日期范围、应用名过滤、自动刷新与设置弹窗。
 * 组件只负责渲染，数据流由 `useMonitorData` 承担。
 */
export function useDashboard(): DashboardApi {
  const [baseConfig, setBaseConfig] = useState<MonitorClientConfig | null>(readInitialConfig)
  const [dateRange, setDateRange] = useState<DateRange>(() =>
    resolveDefaultRange(DEFAULT_DATE_RANGE_DAYS),
  )
  const [appFilter, setAppFilter] = useState(DEFAULT_APP)
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(
    DEFAULT_REFRESH_INTERVAL_MS,
  )
  const [settingsOpen, setSettingsOpen] = useState(false)

  const config = useMemo<MonitorClientConfig | null>(
    () => (baseConfig ? { ...baseConfig, app: appFilter } : null),
    [baseConfig, appFilter],
  )

  const range = useMemo(() => toQueryRange(dateRange), [dateRange])

  const { status, error, snapshot, reload } = useMonitorData(config, range, autoRefreshInterval)

  const applyConfig = useCallback((next: MonitorClientConfig) => {
    setBaseConfig(next)
    setAppFilter(next.app ?? '')
    setSettingsOpen(false)
  }, [])

  const openSettings = useCallback(() => setSettingsOpen(true), [])
  const closeSettings = useCallback(() => setSettingsOpen(false), [])

  return {
    baseConfig,
    config,
    dateRange,
    setDateRange,
    appFilter,
    setAppFilter,
    autoRefreshInterval,
    setAutoRefreshInterval,
    settingsOpen,
    openSettings,
    closeSettings,
    applyConfig,
    status,
    error,
    snapshot,
    range,
    reload,
  }
}
