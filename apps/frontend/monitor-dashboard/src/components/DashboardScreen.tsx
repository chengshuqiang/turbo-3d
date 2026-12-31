import { Alert, Button, Empty, Modal } from 'antd'
import { AppHeader } from '@/components/AppHeader'
import { ChartPanel } from '@/components/ChartPanel'
import { ComparePanel } from '@/components/ComparePanel'
import { ConfigGate } from '@/components/ConfigGate'
import { ErrorDetailDrawer } from '@/components/ErrorDetailDrawer'
import { ErrorEventTable } from '@/components/ErrorEventTable'
import { ErrorPage } from '@/components/ErrorPage'
import { MetricOverview } from '@/components/MetricOverview'
import { PageSessionTable } from '@/components/PageSessionTable'
import { CategoryChart } from '@/components/charts/CategoryChart'
import { DistributionChart } from '@/components/charts/DistributionChart'
import { DurationChart } from '@/components/charts/DurationChart'
import { ErrorTypeChart } from '@/components/charts/ErrorTypeChart'
import { TrendChart } from '@/components/charts/TrendChart'
import { SETTINGS_MODAL_TITLE } from '@/constants'
import { useDashboard } from '@/hooks/use-dashboard'
import type { DashboardScreenProps } from '@/types'

/** 已登录后的大屏主体：查询条件、图表、错误明细与设置弹窗。 */
export function DashboardScreen({ email, onSignOut, signOutLoading }: DashboardScreenProps) {
  const {
    baseConfig,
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
  } = useDashboard()

  const panelsLoading = status === 'loading'
  const aggregateLoading = aggregateStatus === 'loading'
  /** 查询成功但区间内没有任何事件：整页展示统一空态，不再铺满空图表。 */
  const hasNoData = status === 'success' && snapshot?.totalEvents === 0

  return (
    <div className="dashboard">
      <AppHeader
        view={view}
        onViewChange={setView}
        dateRange={dateRange}
        onDateRangeChange={setDateRange}
        app={appFilter}
        onAppChange={setAppFilter}
        autoRefreshInterval={autoRefreshInterval}
        onAutoRefreshIntervalChange={setAutoRefreshInterval}
        compareEnabled={compareEnabled}
        onCompareEnabledChange={setCompareEnabled}
        onRefresh={reload}
        onOpenSettings={openSettings}
        loading={status === 'loading'}
        range={range}
        email={email}
        onSignOut={onSignOut}
        signOutLoading={signOutLoading}
      />

      {/* 头部固定，仅内容区滚动：上下滚动时导航与查询条件保持不动 */}
      <div className="dashboard-scroll">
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
          {view === 'overview' && hasNoData ? (
            <div className="dashboard-empty">
              <Empty description="暂无数据" />
            </div>
          ) : view === 'overview' ? (
            <>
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
                <ChartPanel
                  title="页面平均停留时长"
                  subtitle="基于页面离开事件"
                  loading={panelsLoading}
                >
                  <DurationChart rows={snapshot?.durationRanking ?? []} />
                </ChartPanel>
              </div>
              <div className="panel-grid">
                <ChartPanel title="浏览器分布" subtitle="服务端聚合" loading={aggregateLoading}>
                  <DistributionChart counts={aggregate?.byBrowser ?? []} />
                </ChartPanel>
                <ChartPanel title="页面事件分布" subtitle="服务端聚合" loading={aggregateLoading}>
                  <DistributionChart counts={aggregate?.byPage ?? []} />
                </ChartPanel>
              </div>
              <div className="panel-grid">
                <ChartPanel title="设备分布" subtitle="按设备平台聚合" loading={aggregateLoading}>
                  <DistributionChart counts={aggregate?.byDevice ?? []} />
                </ChartPanel>
                <ChartPanel
                  title="慢接口排行"
                  subtitle="耗时超过阈值的接口调用次数"
                  loading={aggregateLoading}
                >
                  <DistributionChart counts={aggregate?.bySlowApi ?? []} />
                </ChartPanel>
              </div>
              {compareEnabled ? (
                <ChartPanel
                  title="环比对比"
                  subtitle={`本期 ${range.from} ~ ${range.to}，上期 ${previousRange.from} ~ ${previousRange.to}`}
                  loading={aggregateLoading}
                >
                  <ComparePanel
                    rows={comparison}
                    loading={aggregateLoading}
                    previousRange={previousRange}
                  />
                </ChartPanel>
              ) : null}
              <ChartPanel
                title="页面会话生命周期"
                subtitle="页面名称、进入 / 离开 / 刷新时间与刷新次数"
                loading={panelsLoading}
              >
                <PageSessionTable rows={snapshot?.pageSessions ?? []} />
              </ChartPanel>
              <ChartPanel
                title="错误明细"
                subtitle="按事件时间倒序，点击行查看堆栈"
                loading={panelsLoading}
              >
                <ErrorEventTable rows={snapshot?.errorRows ?? []} onSelect={selectError} />
              </ChartPanel>
            </>
          ) : (
            <ErrorPage
              source={view === 'backend-errors' ? 'backend' : 'frontend'}
              rows={
                snapshot?.errorRowsBySource[view === 'backend-errors' ? 'backend' : 'frontend'] ??
                []
              }
              loading={panelsLoading}
              onSelect={selectError}
            />
          )}
        </main>
      </div>

      <ErrorDetailDrawer row={selectedError} open={Boolean(selectedError)} onClose={closeError} />

      <Modal
        title={SETTINGS_MODAL_TITLE}
        open={settingsOpen}
        footer={null}
        onCancel={closeSettings}
      >
        <ConfigGate initial={baseConfig} compact onSubmit={applyConfig} onCancel={closeSettings} />
      </Modal>
    </div>
  )
}
