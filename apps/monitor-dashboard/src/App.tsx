import { useCallback, useMemo, useState } from 'react'
import { Alert, Button, ConfigProvider, Modal, Spin, theme } from 'antd'
import { AppHeader } from './components/AppHeader'
import { ChartPanel } from './components/ChartPanel'
import { ConfigGate } from './components/ConfigGate'
import { ErrorEventTable } from './components/ErrorEventTable'
import { MetricOverview } from './components/MetricOverview'
import { PageSessionTable } from './components/PageSessionTable'
import { CategoryChart } from './components/charts/CategoryChart'
import { DurationChart } from './components/charts/DurationChart'
import { ErrorTypeChart } from './components/charts/ErrorTypeChart'
import { TrendChart } from './components/charts/TrendChart'
import { DEFAULT_APP, DEFAULT_QUERY_TOKEN, DEFAULT_RANGE_DAYS } from './constants'
import { useMonitorData } from './hooks/use-monitor-data'
import type { MonitorClientConfig } from './types'

function readInitialConfig(): MonitorClientConfig | null {
  if (!DEFAULT_QUERY_TOKEN || DEFAULT_QUERY_TOKEN.startsWith('replace')) return null
  return {
    baseUrl: import.meta.env.VITE_MONITOR_API_BASE_URL?.trim() || 'http://127.0.0.1:4010',
    token: DEFAULT_QUERY_TOKEN,
  }
}

export function App() {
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

  const handleConfigure = useCallback((next: MonitorClientConfig) => {
    setBaseConfig(next)
    setAppFilter(next.app ?? '')
    setSettingsOpen(false)
  }, [])

  const content = config ? (
    <div className="dashboard">
      <AppHeader
        days={days}
        onDaysChange={setDays}
        app={appFilter}
        onAppChange={setAppFilter}
        autoRefresh={autoRefresh}
        onAutoRefreshChange={setAutoRefresh}
        onRefresh={reload}
        onOpenSettings={() => setSettingsOpen(true)}
        loading={status === 'loading'}
        range={range}
      />

      {status === 'error' ? (
        <Alert
          className="dashboard-alert"
          type="error"
          showIcon
          message="查询监控数据失败"
          description={error}
          action={
            <Button size="small" onClick={reload}>
              重试
            </Button>
          }
        />
      ) : null}

      <main className="dashboard-body">
        {snapshot ? (
          <>
            <MetricOverview summary={snapshot.summary} />
            <div className="panel-grid">
              <ChartPanel title="事件趋势" subtitle={`${range.from} ~ ${range.to}`}>
                <TrendChart points={snapshot.trend} />
              </ChartPanel>
              <ChartPanel title="事件分类分布" subtitle={`共 ${snapshot.totalEvents} 条事件`}>
                <CategoryChart counts={snapshot.categoryCounts} />
              </ChartPanel>
            </div>
            <div className="panel-grid">
              <ChartPanel title="错误类型分布" subtitle="js-error / resource-error">
                <ErrorTypeChart counts={snapshot.errorTypeCounts} />
              </ChartPanel>
              <ChartPanel title="页面平均停留时长" subtitle="基于页面离开事件">
                <DurationChart rows={snapshot.durationRanking} />
              </ChartPanel>
            </div>
            <ChartPanel
              title="页面会话生命周期"
              subtitle="页面名称、进入 / 离开 / 刷新时间与刷新次数"
            >
              <PageSessionTable rows={snapshot.pageSessions} />
            </ChartPanel>
            <ChartPanel title="错误明细" subtitle="按事件时间倒序">
              <ErrorEventTable rows={snapshot.errorRows} />
            </ChartPanel>
          </>
        ) : (
          <div className="dashboard-loading">
            <Spin size="large" />
            <span>正在加载监控数据…</span>
          </div>
        )}
      </main>
    </div>
  ) : (
    <div className="gate">
      <ConfigGate initial={baseConfig} onSubmit={handleConfigure} />
    </div>
  )

  return (
    <ConfigProvider
      theme={{
        algorithm: theme.darkAlgorithm,
        token: {
          colorPrimary: '#12b981',
          colorBgBase: '#070b16',
          colorTextBase: '#e2e8f0',
          borderRadius: 10,
          fontFamily:
            "'Inter', 'PingFang SC', 'Microsoft YaHei', -apple-system, BlinkMacSystemFont, sans-serif",
        },
      }}
    >
      {content}
      <Modal
        title="监控服务配置"
        open={settingsOpen}
        footer={null}
        onCancel={() => setSettingsOpen(false)}
      >
        <ConfigGate
          initial={baseConfig}
          compact
          onSubmit={handleConfigure}
          onCancel={() => setSettingsOpen(false)}
        />
      </Modal>
    </ConfigProvider>
  )
}
