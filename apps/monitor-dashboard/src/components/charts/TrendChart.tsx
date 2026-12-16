import { useMemo } from 'react'
import { Empty } from 'antd'
import { CHART_COLORS } from '../../constants'
import type { TrendPoint } from '../../types'
import { ChartCanvas } from '../ChartCanvas'

const AXIS_COLOR = '#94a3b8'
const SPLIT_COLOR = 'rgba(148, 163, 184, 0.16)'

export function TrendChart({ points }: { points: TrendPoint[] }) {
  const option = useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      legend: {
        data: ['事件量', '错误量'],
        top: 0,
        right: 0,
        textStyle: { color: AXIS_COLOR },
      },
      grid: { left: 52, right: 16, top: 40, bottom: 28 },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: points.map((point) => point.label),
        axisLine: { lineStyle: { color: SPLIT_COLOR } },
        axisLabel: { color: AXIS_COLOR },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: AXIS_COLOR },
        splitLine: { lineStyle: { color: SPLIT_COLOR } },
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

  if (points.length === 0) return <Empty description="暂无趋势数据" />
  return <ChartCanvas option={option} height={280} />
}
