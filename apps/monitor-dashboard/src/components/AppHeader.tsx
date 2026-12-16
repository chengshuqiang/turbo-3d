import { Button, Input, Select, Switch, Tag } from 'antd'
import { DASHBOARD_SUBTITLE, DASHBOARD_TITLE, RANGE_PRESETS } from '../constants'
import { useAppHeader } from '../hooks/use-app-header'
import type { AppHeaderProps } from '../types'

export function AppHeader({
  days,
  onDaysChange,
  app,
  onAppChange,
  autoRefresh,
  onAutoRefreshChange,
  onRefresh,
  onOpenSettings,
  loading,
  range,
}: AppHeaderProps) {
  const { draftApp, setDraftApp, commitApp, updatedAtLabel } = useAppHeader(app, onAppChange)

  return (
    <header className="topbar">
      <div className="topbar-title">
        <h1>{DASHBOARD_TITLE}</h1>
        <p>{DASHBOARD_SUBTITLE}</p>
      </div>

      <div className="topbar-controls">
        <Select
          value={days}
          onChange={onDaysChange}
          options={RANGE_PRESETS.map((preset) => ({ label: preset.label, value: preset.value }))}
          style={{ width: 130 }}
        />
        <Input
          value={draftApp}
          onChange={(event) => setDraftApp(event.target.value)}
          onPressEnter={commitApp}
          onBlur={commitApp}
          placeholder="按应用名过滤，回车生效"
          allowClear
          style={{ width: 220 }}
        />
        <Button onClick={onRefresh} loading={loading} type="primary">
          刷新
        </Button>
        <div className="switch-group">
          <Switch checked={autoRefresh} onChange={onAutoRefreshChange} size="small" />
          <span>自动刷新</span>
        </div>
        <Button onClick={onOpenSettings}>配置</Button>
      </div>

      <div className="topbar-meta">
        <Tag color="green">{`${range.from} ~ ${range.to}`}</Tag>
        <span className="topbar-timestamp">{`更新于 ${updatedAtLabel}`}</span>
      </div>
    </header>
  )
}
