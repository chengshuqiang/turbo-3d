import { useEffect, useState } from 'react'
import { Button, Input, Select, Switch, Tag } from 'antd'
import { DASHBOARD_SUBTITLE, DASHBOARD_TITLE, RANGE_PRESETS } from '../constants'
import type { MonitorQueryRange } from '../types'
import { formatDateTime } from '@3d-studio/utils'

interface AppHeaderProps {
  days: number
  onDaysChange: (days: number) => void
  app: string
  onAppChange: (app: string) => void
  autoRefresh: boolean
  onAutoRefreshChange: (value: boolean) => void
  onRefresh: () => void
  onOpenSettings: () => void
  loading: boolean
  range: MonitorQueryRange
}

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
  const [draftApp, setDraftApp] = useState(app)

  useEffect(() => {
    setDraftApp(app)
  }, [app])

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
          onPressEnter={() => onAppChange(draftApp.trim())}
          onBlur={() => onAppChange(draftApp.trim())}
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
        <span className="topbar-timestamp">{`更新于 ${formatDateTime(new Date().toISOString())}`}</span>
      </div>
    </header>
  )
}
