import { CHART_HEIGHT } from '@/constants'
import { useDurationChartOption } from '@/hooks/use-chart-options'
import type { DurationChartProps } from '@/types'
import { ChartCanvas } from '@/components/ChartCanvas'
import { ChartEmpty } from '@/components/ChartEmpty'

export function DurationChart({ rows }: DurationChartProps) {
  const option = useDurationChartOption(rows)

  if (rows.length === 0) return <ChartEmpty description="暂无页面停留时长" />
  return <ChartCanvas option={option} height={CHART_HEIGHT} />
}
