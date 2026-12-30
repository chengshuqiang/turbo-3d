import { useMemo } from 'react'
import { Button, DatePicker, Input, Select } from 'antd'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import {
  DASHBOARD_SUBTITLE,
  DASHBOARD_TITLE,
  DATE_RANGE_PRESETS,
  REFRESH_INTERVAL_PRESETS,
} from '@/constants'
import { useAppHeader } from '@/hooks/use-app-header'
import { ThemeToggle } from '@/components/ThemeToggle'
import type { AppHeaderProps, DateRange } from '@/types'

const { RangePicker } = DatePicker

export function AppHeader({
  dateRange,
  onDateRangeChange,
  app,
  onAppChange,
  autoRefreshInterval,
  onAutoRefreshIntervalChange,
  onRefresh,
  onOpenSettings,
  loading,
}: AppHeaderProps) {
  const { draftApp, setDraftApp, commitApp } = useAppHeader(app, onAppChange)

  /** 快捷入口按点击时刻计算，避免页面长时间打开后区间过期。 */
  const presets = useMemo(
    () =>
      DATE_RANGE_PRESETS.map((preset) => ({
        label: preset.label,
        value: [dayjs().subtract(preset.days - 1, 'day'), dayjs()] as DateRange,
      })),
    [],
  )

  function handleRangeChange(values: [Dayjs | null, Dayjs | null] | null): void {
    if (!values?.[0] || !values[1]) {
      return
    }
    onDateRangeChange([values[0], values[1]])
  }

  return (
    <header className="topbar">
      <div className="topbar-title">
        <h1>{DASHBOARD_TITLE}</h1>
        <p>{DASHBOARD_SUBTITLE}</p>
      </div>

      <div className="topbar-right">
        <RangePicker
          className="topbar-control--range"
          value={dateRange}
          onChange={handleRangeChange}
          presets={presets}
          allowClear={false}
          format="YYYY-MM-DD"
        />
        <Input
          className="topbar-control--app"
          value={draftApp}
          onChange={(event) => setDraftApp(event.target.value)}
          onPressEnter={commitApp}
          onBlur={commitApp}
          placeholder="按应用名过滤，回车生效"
          allowClear
        />
        <Button onClick={onRefresh} loading={loading} type="primary">
          刷新
        </Button>
        <div className="refresh-group">
          <span>自动刷新</span>
          <Select
            className="topbar-control--refresh"
            value={autoRefreshInterval}
            onChange={onAutoRefreshIntervalChange}
            options={REFRESH_INTERVAL_PRESETS.map((item) => ({
              label: item.label,
              value: item.value,
            }))}
          />
        </div>
        <Button onClick={onOpenSettings}>配置</Button>
        <ThemeToggle />
      </div>
    </header>
  )
}
