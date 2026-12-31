import { CHART_HEIGHT } from '@/constants'
import { useTrendChartOption } from '@/hooks/use-chart-options'
import type { TrendChartProps } from '@/types'
import { ChartCanvas } from '@/components/ChartCanvas'
import { ChartEmpty } from '@/components/ChartEmpty'

export function TrendChart({ points }: TrendChartProps) {
  const option = useTrendChartOption(points)

  if (points.length === 0) return <ChartEmpty description="暂无趋势数据" />
  return <ChartCanvas option={option} height={CHART_HEIGHT} />
}
