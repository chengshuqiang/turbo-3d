import { CHART_HEIGHT } from '@/constants'
import { useDistributionChartOption } from '@/hooks/use-chart-options'
import { ChartCanvas } from '@/components/ChartCanvas'
import { ChartEmpty } from '@/components/ChartEmpty'
import type { DistributionChartProps } from '@/types'

/** 多维分布图：浏览器 / 页面 / 错误类型等排行榜共用。 */
export function DistributionChart({ counts }: DistributionChartProps) {
  const option = useDistributionChartOption(counts)

  if (counts.length === 0) return <ChartEmpty description="暂无数据" />
  return <ChartCanvas option={option} height={CHART_HEIGHT} />
}
