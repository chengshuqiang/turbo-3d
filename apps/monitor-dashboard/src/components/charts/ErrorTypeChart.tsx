import { Empty } from 'antd'
import { CHART_HEIGHT } from '../../constants'
import { useErrorTypeChartOption } from '../../hooks/use-chart-options'
import type { ErrorTypeChartProps } from '../../types'
import { ChartCanvas } from '../ChartCanvas'

export function ErrorTypeChart({ counts }: ErrorTypeChartProps) {
  const option = useErrorTypeChartOption(counts)

  if (counts.length === 0) return <Empty description="当前区间没有错误事件" />
  return <ChartCanvas option={option} height={CHART_HEIGHT} />
}
