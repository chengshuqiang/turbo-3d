import { useMemo } from 'react'
import type { EChartsCoreOption } from 'echarts/core'
import { formatDuration } from '@3d-studio/utils'
import { CHART_PALETTES } from '@/constants'
import { useThemeMode } from '@/hooks/use-theme-mode'
import type { CategoryCount, NameCount, PageSessionRow, TrendPoint } from '@/types'

/** 事件趋势图 option：事件量与错误量双折线。 */
export function useTrendChartOption(points: TrendPoint[]): EChartsCoreOption {
  const { mode } = useThemeMode()
  const palette = CHART_PALETTES[mode]
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      legend: {
        data: ['事件量', '错误量'],
        top: 0,
        right: 0,
        textStyle: { color: palette.axisText },
      },
      grid: { left: 52, right: 16, top: 40, bottom: 28 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: points.map((point) => point.label),
        axisLine: { lineStyle: { color: palette.splitLine } },
        axisLabel: { color: palette.axisText },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: palette.axisText },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          name: '事件量',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: points.map((point) => point.events),
          itemStyle: { color: palette.series[0] },
          areaStyle: { opacity: 0.16, color: palette.series[0] },
        },
        {
          name: '错误量',
          type: 'line',
          smooth: true,
          showSymbol: false,
          data: points.map((point) => point.errors),
          itemStyle: { color: palette.danger },
        },
      ],
    }),
    [points, palette],
  )
}

/** 事件分类分布 option：单柱状图，分类较多时倾斜横轴文字。 */
export function useCategoryChartOption(counts: CategoryCount[]): EChartsCoreOption {
  const { mode } = useThemeMode()
  const palette = CHART_PALETTES[mode]
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 52, right: 20, top: 24, bottom: 48 },
      xAxis: {
        type: 'category',
        data: counts.map((item) => item.label),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: {
          color: palette.axisText,
          interval: 0,
          rotate: counts.length > 5 ? 20 : 0,
        },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: palette.axisText },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 36,
          data: counts.map((item) => item.count),
          itemStyle: { color: palette.series[0], borderRadius: [6, 6, 0, 0] },
        },
      ],
    }),
    [counts, palette],
  )
}

/** 错误类型分布 option：环形饼图。 */
export function useErrorTypeChartOption(counts: NameCount[]): EChartsCoreOption {
  const { mode } = useThemeMode()
  const palette = CHART_PALETTES[mode]
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: {
        bottom: 0,
        textStyle: { color: palette.axisText },
        itemWidth: 10,
        itemHeight: 10,
      },
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: palette.pieBorder, borderWidth: 2 },
          label: { color: palette.pieLabel, formatter: '{b}\n{c}' },
          labelLine: { lineStyle: { color: palette.pieLabelLine } },
          data: counts.map((item, index) => ({
            name: item.name,
            value: item.count,
            itemStyle: {
              color: palette.series[index % palette.series.length] ?? palette.series[0],
            },
          })),
        },
      ],
    }),
    [counts, palette],
  )
}

/** 多维分布 option：横向条形图，数量多的排在上面。 */
export function useDistributionChartOption(counts: NameCount[]): EChartsCoreOption {
  const { mode } = useThemeMode()
  const palette = CHART_PALETTES[mode]
  const ordered = useMemo(() => [...counts].reverse(), [counts])
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
      grid: { left: 108, right: 32, top: 20, bottom: 28 },
      xAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: palette.axisText },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((item) => item.name),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.axisText, width: 100, overflow: 'truncate' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 16,
          data: ordered.map((item) => item.count),
          itemStyle: { color: palette.series[0], borderRadius: [0, 6, 6, 0] },
        },
      ],
    }),
    [ordered, palette],
  )
}

/** 停留时长排行 option：横向条形图，按平均停留时长倒序。 */ export function useDurationChartOption(
  rows: PageSessionRow[],
): EChartsCoreOption {
  const { mode } = useThemeMode()
  const palette = CHART_PALETTES[mode]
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
        axisLabel: { color: palette.axisText, formatter: '{value} ms' },
        splitLine: { lineStyle: { color: palette.splitLine } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((row) => row.name),
        axisLine: { lineStyle: { color: palette.axisLine } },
        axisLabel: { color: palette.axisText, width: 88, overflow: 'truncate' },
      },
      series: [
        {
          type: 'bar',
          barMaxWidth: 18,
          data: ordered.map((row) => row.avgDurationMs),
          itemStyle: { color: palette.series[0], borderRadius: [0, 6, 6, 0] },
        },
      ],
    }),
    [ordered, palette],
  )
}
