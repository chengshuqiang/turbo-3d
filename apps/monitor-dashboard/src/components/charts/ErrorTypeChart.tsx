import { useMemo } from 'react'
import { Empty } from 'antd'
import { CHART_COLORS } from '../../constants'
import type { NameCount } from '../../types'
import { ChartCanvas } from '../ChartCanvas'

export function ErrorTypeChart({ counts }: { counts: NameCount[] }) {
  const option = useMemo(
    () => ({
      backgroundColor: 'transparent',
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      legend: {
        bottom: 0,
        textStyle: { color: '#94a3b8' },
        itemWidth: 10,
        itemHeight: 10,
      },
      series: [
        {
          type: 'pie',
          radius: ['46%', '72%'],
          center: ['50%', '44%'],
          avoidLabelOverlap: true,
          itemStyle: { borderColor: '#0b1224', borderWidth: 2 },
          label: { color: '#cbd5f5', formatter: '{b}\n{c}' },
          labelLine: { lineStyle: { color: 'rgba(148, 163, 184, 0.4)' } },
          data: counts.map((item, index) => ({
            name: item.name,
            value: item.count,
            itemStyle: { color: CHART_COLORS[index % CHART_COLORS.length] ?? CHART_COLORS[6] },
          })),
        },
      ],
    }),
    [counts],
  )

  if (counts.length === 0) return <Empty description="当前区间没有错误事件" />
  return <ChartCanvas option={option} height={280} />
}
