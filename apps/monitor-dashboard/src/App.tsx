import { Alert, Button, ConfigProvider, Modal } from 'antd'
import { AppHeader } from '@/components/AppHeader'
import { ChartPanel } from '@/components/ChartPanel'
import { ConfigGate } from '@/components/ConfigGate'
import { ErrorEventTable } from '@/components/ErrorEventTable'
import { MetricOverview } from '@/components/MetricOverview'
import { PageSessionTable } from '@/components/PageSessionTable'
import { CategoryChart } from '@/components/charts/CategoryChart'
import { DurationChart } from '@/components/charts/DurationChart'
import { ErrorTypeChart } from '@/components/charts/ErrorTypeChart'
import { TrendChart } from '@/components/charts/TrendChart'
import { DASHBOARD_THEMES } from '@/constants'
import { useDashboard } from '@/hooks/use-dashboard'
import { useThemeMode } from '@/hooks/use-theme-mode'

export function App() {
  const { mode } = useThemeMode()
  const {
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
  } = useDashboard()

  const panelsLoading = status === 'loading'

  const content = config ? (
    <div className="dashboard">
      <AppHeader
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        app={appFilter}
        onAppChange={setAppFilter}
        autoRefreshInterval={autoRefreshInterval}
        onAutoRefreshIntervalChange={setAutoRefreshInterval}
        onRefresh={reload}
        onOpenSettings={openSettings}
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
        {snapshot ? <MetricOverview summary={snapshot.summary} /> : null}
        <div className="panel-grid">
          <ChartPanel
            title="事件趋势"
            subtitle={`${range.from} ~ ${range.to}`}
            loading={panelsLoading}
          >
            <TrendChart points={snapshot?.trend ?? []} />
          </ChartPanel>
          <ChartPanel
            title="事件分类分布"
            subtitle={`共 ${snapshot?.totalEvents ?? 0} 条事件`}
            loading={panelsLoading}
          >
            <CategoryChart counts={snapshot?.categoryCounts ?? []} />
          </ChartPanel>
        </div>
        <div className="panel-grid">
          <ChartPanel
            title="错误类型分布"
            subtitle="js-error / resource-error"
            loading={panelsLoading}
          >
            <ErrorTypeChart counts={snapshot?.errorTypeCounts ?? []} />
          </ChartPanel>
          <ChartPanel title="页面平均停留时长" subtitle="基于页面离开事件" loading={panelsLoading}>
            <DurationChart rows={snapshot?.durationRanking ?? []} />
          </ChartPanel>
        </div>
        <ChartPanel
          title="页面会话生命周期"
          subtitle="页面名称、进入 / 离开 / 刷新时间与刷新次数"
          loading={panelsLoading}
        >
          <PageSessionTable rows={snapshot?.pageSessions ?? []} />
        </ChartPanel>
        <ChartPanel title="错误明细" subtitle="按事件时间倒序" loading={panelsLoading}>
          <ErrorEventTable rows={snapshot?.errorRows ?? []} />
        </ChartPanel>
      </main>
    </div>
  ) : (
    <div className="gate">
      <ConfigGate initial={baseConfig} onSubmit={applyConfig} />
    </div>
  )

  return (
    <ConfigProvider theme={DASHBOARD_THEMES[mode]}>
      {content}
      <Modal title="监控服务配置" open={settingsOpen} footer={null} onCancel={closeSettings}>
        <ConfigGate initial={baseConfig} compact onSubmit={applyConfig} onCancel={closeSettings} />
      </Modal>
    </ConfigProvider>
  )
}
