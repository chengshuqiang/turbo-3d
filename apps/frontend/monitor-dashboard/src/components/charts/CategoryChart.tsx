import { CHART_HEIGHT } from '@/constants'
import { useCategoryChartOption } from '@/hooks/use-chart-options'
import type { CategoryChartProps } from '@/types'
import { ChartCanvas } from '@/components/ChartCanvas'
import { ChartEmpty } from '@/components/ChartEmpty'

export function CategoryChart({ counts }: CategoryChartProps) {
  const option = useCategoryChartOption(counts)

  if (counts.length === 0) return <ChartEmpty description="暂无分类数据" />
  return <ChartCanvas option={option} height={CHART_HEIGHT} />
}
