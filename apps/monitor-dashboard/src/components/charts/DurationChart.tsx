import { useMemo } from 'react'
import { Empty } from 'antd'
import { CHART_COLORS } from '../../constants'
import type { PageSessionRow } from '../../types'
import { formatDuration } from '@3d-studio/utils'
import { ChartCanvas } from '../ChartCanvas'

export function DurationChart({ rows }: { rows: PageSessionRow[] }) {
  const ordered = useMemo(() => [...rows].reverse(), [rows])
  const option = useMemo(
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
        axisLabel: { color: '#94a3b8', formatter: '{value} ms' },
        splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.16)' } },
      },
      yAxis: {
        type: 'category',
        data: ordered.map((row) => row.name),
        axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.3)' } },
        axisLabel: { color: '#94a3b8', width: 88, overflow: 'truncate' },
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

  if (rows.length === 0) return <Empty description="暂无页面停留时长" />
  return <ChartCanvas option={option} height={280} />
}
