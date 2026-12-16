import type { MonitorSummary } from '../types'
import { formatCount, formatDuration, formatPercent } from '@3d-studio/utils'

interface MetricItem {
  label: string
  value: string
  hint: string
  tone?: 'brand' | 'warning' | 'danger'
}

export function MetricOverview({ summary }: { summary: MonitorSummary }) {
  const apiFailureRate = summary.apiRequests > 0 ? summary.apiFailures / summary.apiRequests : 0
  const items: MetricItem[] = [
    {
      label: '页面浏览量',
      value: formatCount(summary.pageViews),
      hint: 'page 事件数',
      tone: 'brand',
    },
    {
      label: '页面数',
      value: formatCount(summary.uniquePages),
      hint: '去重后的页面名称',
      tone: 'brand',
    },
    {
      label: '刷新次数',
      value: formatCount(summary.refreshes),
      hint: 'refreshCount > 0 的页面事件',
      tone: 'warning',
    },
    {
      label: '错误总数',
      value: formatCount(summary.errorCount),
      hint: `JS ${summary.jsErrors} · 资源 ${summary.resourceErrors}`,
      tone: summary.errorCount > 0 ? 'danger' : 'brand',
    },
    {
      label: '接口失败率',
      value: formatPercent(apiFailureRate),
      hint: `失败 ${summary.apiFailures} / 请求 ${summary.apiRequests}`,
      tone: apiFailureRate > 0.05 ? 'danger' : 'brand',
    },
    {
      label: '平均停留时长',
      value: formatDuration(summary.avgPageDurationMs),
      hint: '基于 page 离开事件',
      tone: 'brand',
    },
  ]

  return (
    <div className="metric-grid">
      {items.map((item) => (
        <div className={`metric-card metric-card-${item.tone ?? 'brand'}`} key={item.label}>
          <span className="metric-label">{item.label}</span>
          <strong className="metric-value">{item.value}</strong>
          <span className="metric-hint">{item.hint}</span>
        </div>
      ))}
    </div>
  )
}
