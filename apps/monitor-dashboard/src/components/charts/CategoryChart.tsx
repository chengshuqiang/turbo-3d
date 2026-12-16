import { useMemo } from 'react'
import { Empty } from 'antd'
import { CHART_COLORS } from '../../constants'
import type { CategoryCount } from '../../types'
import { ChartCanvas } from '../ChartCanvas'

export function CategoryChart({ counts }: { counts: CategoryCount[] }) {
  const option = useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'axis' },
      grid: { left: 52, right: 20, top: 24, bottom: 48 },
      xAxis: {
        type: 'category',
        data: counts.map((item) => item.label),
        axisLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.3)' } },
        axisLabel: { color: '#94a3b8', interval: 0, rotate: counts.length > 5 ? 20 : 0 },
      },
      yAxis: {
        type: 'value',
        minInterval: 1,
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.16)' } },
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

  if (counts.length === 0) return <Empty description="暂无分类数据" />
  return <ChartCanvas option={option} height={280} />
}
