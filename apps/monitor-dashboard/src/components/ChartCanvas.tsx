import type { EChartsCoreOption } from 'echarts/core'
import { useEcharts } from '../hooks/use-echarts'

interface ChartCanvasProps {
  option: EChartsCoreOption
  height?: number
}

export function ChartCanvas({ option, height = 260 }: ChartCanvasProps) {
  const containerRef = useEcharts(option)
  return <div className="chart-canvas" style={{ height }} ref={containerRef} />
}
