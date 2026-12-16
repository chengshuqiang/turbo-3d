import { useMemo } from 'react'
import { formatCount, formatDuration, formatPercent } from '@3d-studio/utils'
import { API_FAILURE_RATE_WARNING } from '../constants'
import type { MetricItem, MonitorSummary } from '../types'

/** 指标卡派生数据：把聚合结果转成展示项，组件只负责渲染。 */
export function useMetricItems(summary: MonitorSummary): MetricItem[] {
  return useMemo(() => {
    const apiFailureRate = summary.apiRequests > 0 ? summary.apiFailures / summary.apiRequests : 0
    return [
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
        tone: apiFailureRate > API_FAILURE_RATE_WARNING ? 'danger' : 'brand',
      },
      {
        label: '平均停留时长',
        value: formatDuration(summary.avgPageDurationMs),
        hint: '基于 page 离开事件',
        tone: 'brand',
      },
    ]
  }, [summary])
}
