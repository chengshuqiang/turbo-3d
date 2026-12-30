import { CHART_HEIGHT } from '@/constants'
import { useEcharts } from '@/hooks/use-echarts'
import type { ChartCanvasProps } from '@/types'

/** ECharts 容器：实例生命周期由 `useEcharts` 管理。 */
export function ChartCanvas({ option, height = CHART_HEIGHT }: ChartCanvasProps) {
  const containerRef = useEcharts(option)
  return <div className="chart-canvas" style={{ height }} ref={containerRef} />
}
