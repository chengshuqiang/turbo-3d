import { useCallback, useMemo, useState } from 'react'
import {
  DEFAULT_APP,
  DEFAULT_BASE_URL,
  DEFAULT_QUERY_TOKEN,
  DEFAULT_RANGE_DAYS,
} from '../constants'
import { useMonitorData } from './use-monitor-data'
import type { DashboardApi, MonitorClientConfig } from '../types'

/** 首屏配置：只有配置了查询令牌才自动连接，否则展示配置表单。 */
function readInitialConfig(): MonitorClientConfig | null {
  if (!DEFAULT_QUERY_TOKEN || DEFAULT_QUERY_TOKEN.startsWith('replace')) return null
  return { baseUrl: DEFAULT_BASE_URL, token: DEFAULT_QUERY_TOKEN }
}

/**
 * 大屏根状态：配置、查询区间、应用名过滤、自动刷新与设置弹窗。
 * 组件只负责渲染，数据流由 `useMonitorData` 承担。
 */
export function useDashboard(): DashboardApi {
  const [baseConfig, setBaseConfig] = useState<MonitorClientConfig | null>(readInitialConfig)
  const [days, setDays] = useState<number>(DEFAULT_RANGE_DAYS)
  const [appFilter, setAppFilter] = useState(DEFAULT_APP)
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const config = useMemo<MonitorClientConfig | null>(
    () => (baseConfig ? { ...baseConfig, app: appFilter } : null),
    [baseConfig, appFilter],
  )

  const { status, error, snapshot, range, reload } = useMonitorData(config, days, autoRefresh)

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
    days,
    setDays,
    appFilter,
    setAppFilter,
    autoRefresh,
    setAutoRefresh,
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
