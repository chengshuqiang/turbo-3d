import { useMemo } from 'react'
import { Button, DatePicker, Input, Menu, Select, Switch } from 'antd'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import {
  DASHBOARD_SUBTITLE,
  DASHBOARD_TITLE,
  DASHBOARD_VIEW_ITEMS,
  DATE_RANGE_PRESETS,
  LOGOUT_LABEL,
  REFRESH_INTERVAL_PRESETS,
} from '@/constants'
import { useAppHeader } from '@/hooks/use-app-header'
import { ThemeToggle } from '@/components/ThemeToggle'
import type { AppHeaderProps, DashboardView, DateRange } from '@/types'

const { RangePicker } = DatePicker

export function AppHeader({
  view,
  onViewChange,
  dateRange,
  onDateRangeChange,
  app,
  onAppChange,
  autoRefreshInterval,
  onAutoRefreshIntervalChange,
  compareEnabled,
  onCompareEnabledChange,
  onRefresh,
  onOpenSettings,
  loading,
  email,
  onSignOut,
  signOutLoading,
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

      <Menu
        className="topbar-menu"
        mode="horizontal"
        selectedKeys={[view]}
        items={DASHBOARD_VIEW_ITEMS.map((item) => ({ key: item.key, label: item.label }))}
        onClick={({ key }) => onViewChange(key as DashboardView)}
      />

      {/* 查询条件行：表单靠左，操作按钮靠右，两端对齐。 */}
      <div className="topbar-filters">
        <div className="topbar-filters__form">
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
          <div className="refresh-group">
            <span>对比上期</span>
            <Switch size="small" checked={compareEnabled} onChange={onCompareEnabledChange} />
          </div>
        </div>
        <div className="topbar-actions">
          <Button onClick={onRefresh} loading={loading} type="primary">
            刷新
          </Button>
          <Button onClick={onOpenSettings}>配置</Button>
          <ThemeToggle />
          <span className="topbar-account">
            <span className="topbar-account__email" title={email}>
              {email}
            </span>
            <Button onClick={onSignOut} loading={signOutLoading}>
              {LOGOUT_LABEL}
            </Button>
          </span>
        </div>
      </div>
    </header>
  )
}
