import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  DEFAULT_APP,
  DEFAULT_BASE_URL,
  DEFAULT_DATE_RANGE_DAYS,
  DEFAULT_QUERY_TOKEN,
  DEFAULT_REFRESH_INTERVAL_MS,
} from '@/constants'
import { useAggregate } from '@/hooks/use-aggregate'
import { useMonitorData } from '@/hooks/use-monitor-data'
import { usePreviousAggregate } from '@/hooks/use-previous-aggregate'
import { buildComparison } from '@/utils/compare'
import { resolveDefaultRange, resolvePreviousRange, toQueryRange } from '@/utils/query'
import type { DashboardApi, DashboardView, DateRange, ErrorRow, MonitorClientConfig } from '@/types'

/** 首屏配置：只有配置了查询令牌才自动连接，否则展示配置表单。 */
function readInitialConfig(): MonitorClientConfig | null {
  if (!DEFAULT_QUERY_TOKEN || DEFAULT_QUERY_TOKEN.startsWith('replace')) return null
  return { baseUrl: DEFAULT_BASE_URL, token: DEFAULT_QUERY_TOKEN }
}

/**
 * 大屏根状态：视图切换、日期范围、应用名过滤、自动刷新与设置弹窗。
 * 组件只负责渲染，数据流由 `useMonitorData` 与 `useAggregate` 承担。
 */
export function useDashboard(): DashboardApi {
  const [baseConfig, setBaseConfig] = useState<MonitorClientConfig | null>(readInitialConfig)
  const [view, setView] = useState<DashboardView>('overview')
  const [dateRange, setDateRange] = useState<DateRange>(() =>
    resolveDefaultRange(DEFAULT_DATE_RANGE_DAYS),
  )
  const [appFilter, setAppFilter] = useState(DEFAULT_APP)
  const [autoRefreshInterval, setAutoRefreshInterval] = useState<number>(
    DEFAULT_REFRESH_INTERVAL_MS,
  )
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [reloadToken, setReloadToken] = useState(0)
  const [selectedError, setSelectedError] = useState<ErrorRow>()
  const [compareEnabled, setCompareEnabled] = useState(false)

  const config = useMemo<MonitorClientConfig | null>(
    () => (baseConfig ? { ...baseConfig, app: appFilter } : null),
    [baseConfig, appFilter],
  )

  const range = useMemo(() => toQueryRange(dateRange), [dateRange])

  const { status, error, snapshot } = useMonitorData(config, range, reloadToken)
  const { status: aggregateStatus, aggregate } = useAggregate(config, range, reloadToken)

  // 环比上期：与当前区间等长且紧邻其前，仅在开启对比时查询。
  const previousRange = useMemo(() => toQueryRange(resolvePreviousRange(dateRange)), [dateRange])
  const { aggregate: previousAggregate } = usePreviousAggregate(
    config,
    previousRange,
    compareEnabled,
    reloadToken,
  )
  const comparison = useMemo(
    () => buildComparison(aggregate, previousAggregate),
    [aggregate, previousAggregate],
  )

  const reload = useCallback(() => setReloadToken((token) => token + 1), [])

  // 自动刷新统一走 reload，避免原始事件与聚合两条数据流各自计时导致刷新不同步。
  useEffect(() => {
    if (!config || autoRefreshInterval <= 0) return
    const timer = setInterval(reload, autoRefreshInterval)
    return () => clearInterval(timer)
  }, [config, autoRefreshInterval, reload])

  const applyConfig = useCallback((next: MonitorClientConfig) => {
    setBaseConfig(next)
    setAppFilter(next.app ?? '')
    setSettingsOpen(false)
  }, [])

  const openSettings = useCallback(() => setSettingsOpen(true), [])
  const closeSettings = useCallback(() => setSettingsOpen(false), [])
  const selectError = useCallback((row: ErrorRow) => setSelectedError(row), [])
  const closeError = useCallback(() => setSelectedError(undefined), [])

  return {
    baseConfig,
    config,
    view,
    setView,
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
    aggregateStatus,
    aggregate,
    compareEnabled,
    setCompareEnabled,
    previousRange,
    comparison,
    selectedError,
    selectError,
    closeError,
    range,
    reload,
  }
}
