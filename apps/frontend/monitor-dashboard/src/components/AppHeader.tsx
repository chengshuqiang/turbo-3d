import { useMemo } from 'react'
import { Button, DatePicker, Dropdown, Input, Menu, Select, Switch } from 'antd'
import dayjs from 'dayjs'
import type { Dayjs } from 'dayjs'
import {
  ACCOUNT_MENU_LOGOUT_KEY,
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

/** 账号下拉箭头：随主题文字色变化，不引入图标依赖。 */
function ChevronDownIcon() {
  return (
    <svg className="topbar-account__caret" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      <path
        d="M4 6.5l4 4 4-4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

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
          <Dropdown
            trigger={['click']}
            menu={{
              items: [
                {
                  key: ACCOUNT_MENU_LOGOUT_KEY,
                  label: LOGOUT_LABEL,
                  danger: true,
                  disabled: signOutLoading,
                },
              ],
              onClick: ({ key }) => {
                if (key === ACCOUNT_MENU_LOGOUT_KEY) onSignOut()
              },
            }}
          >
            <Button type="text" className="topbar-account-trigger">
              <span className="topbar-account__email" title={email}>
                {email}
              </span>
              <ChevronDownIcon />
            </Button>
          </Dropdown>
        </div>
      </div>
    </header>
  )
}
