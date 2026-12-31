import { Empty } from 'antd'
import { CHART_HEIGHT } from '@/constants'
import type { ChartEmptyProps } from '@/types'

/** 图表空态：占满图表高度并上下居中，有无数据切换时面板高度不跳动。 */
export function ChartEmpty({ description }: ChartEmptyProps) {
  return (
    <div className="chart-empty" style={{ height: CHART_HEIGHT }}>
      <Empty description={description} />
    </div>
  )
}
