import { useMemo } from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import { formatDuration } from '@3d-studio/utils'
import {
  CHART_AXIS_LINE_COLOR,
  CHART_AXIS_TEXT_COLOR,
  CHART_COLORS,
  CHART_PIE_BORDER_COLOR,
  CHART_PIE_LABEL_COLOR,
  CHART_PIE_LABEL_LINE_COLOR,
  CHART_SPLIT_LINE_COLOR,
} from '../constants'
import type { CategoryCount, NameCount, PageSessionRow, TrendPoint } from '../types'

/** 事件趋势图 option：事件量与错误量双折线。 */
export function useTrendChartOption(points: TrendPoint[]): EChartsCoreOption {
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      legend: {
        data: ['事件量', '错误量'],
        top: 0,
        right: 0,
        textStyle: { color: CHART_AXIS_TEXT_COLOR },
      },
      grid: { left: 52, right: 16, top: 40, bottom: 28 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: points.map((point) => point.label),
        axisLine: { lineStyle: { color: CHART_SPLIT_LINE_COLOR } },
        axisLabel: { color: CHART_AXIS_TEXT_COLOR },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: CHART_AXIS_TEXT_COLOR },
        splitLine: { lineStyle: { color: CHART_SPLIT_LINE_COLOR } },
      },
      series: [
        {
          name: '事件量',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: points.map((point) => point.events),
          itemStyle: { color: CHART_COLORS[0] },
          areaStyle: { opacity: 0.16, color: CHART_COLORS[0] },
        },
        {
          name: '错误量',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: points.map((point) => point.errors),
          itemStyle: { color: CHART_COLORS[4] },
        },
      ],
    }),
    [points],
  )
}

/** 事件分类分布 option：单柱状图，分类较多时倾斜横轴文字。 */
export function useCategoryChartOption(counts: CategoryCount[]): EChartsCoreOption {
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 52, right: 20, top: 24, bottom: 48 },
      xAxis: {
        type: 'category',
        data: counts.map((item) => item.label),
        axisLine: { lineStyle: { color: CHART_AXIS_LINE_COLOR } },
        axisLabel: {
          color: CHART_AXIS_TEXT_COLOR,
          interval: 0,
          rotate: counts.length > 5 ? 20 : 0,
        },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: CHART_AXIS_TEXT_COLOR },
        splitLine: { lineStyle: { color: CHART_SPLIT_LINE_COLOR } },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 36,
          data: counts.map((item) => item.count),
          itemStyle: { color: CHART_COLORS[1], borderRadius: [6, 6, 0, 0] },
        },
      ],
    }),
    [counts],
  )
}

/** 错误类型分布 option：环形饼图。 */
export function useErrorTypeChartOption(counts: NameCount[]): EChartsCoreOption {
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: {
        bottom: 0,
        textStyle: { color: CHART_AXIS_TEXT_COLOR },
        itemWidth: 10,
        itemHeight: 10,
      },
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: CHART_PIE_BORDER_COLOR, borderWidth: 2 },
          label: { color: CHART_PIE_LABEL_COLOR, formatter: '{b}\n{c}' },
          labelLine: { lineStyle: { color: CHART_PIE_LABEL_LINE_COLOR } },
          data: counts.map((item, index) => ({
            name: item.name,
            value: item.count,
            itemStyle: {
              color: CHART_COLORS[index % CHART_COLORS.length] ?? CHART_COLORS[6],
            },
          })),
        },
      ],
    }),
    [counts],
  )
}

/** 停留时长排行 option：横向条形图，按平均停留时长倒序。 */
export function useDurationChartOption(rows: PageSessionRow[]): EChartsCoreOption {
  const ordered = useMemo(() => [...rows].reverse(), [rows])
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'shadow' },
        valueFormatter: (value: number) => formatDuration(value),
      },
      grid: { left: 96, right: 32, top: 20, bottom: 28 },
      xAxis: {
        type: 'value',
        axisLabel: { color: CHART_AXIS_TEXT_COLOR, formatter: '{value} ms' },
        splitLine: { lineStyle: { color: CHART_SPLIT_LINE_COLOR } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((row) => row.name),
        axisLine: { lineStyle: { color: CHART_AXIS_LINE_COLOR } },
        axisLabel: { color: CHART_AXIS_TEXT_COLOR, width: 88, overflow: 'truncate' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: ordered.map((row) => row.avgDurationMs),
          itemStyle: { color: CHART_COLORS[2], borderRadius: [0, 6, 6, 0] },
        },
      ],
    }),
    [ordered],
  )
}
