import { Table, Tag } from 'antd'
import type { TableProps } from 'antd'
import type { ComparePanelProps, ComparisonRow } from '@/types'

const TREND_LABELS: Record<ComparisonRow['trend'], { text: string; color: string }> = {
  up: { text: '上升', color: 'red' },
  down: { text: '下降', color: 'green' },
  flat: { text: '持平', color: 'default' },
}

const columns: TableProps<ComparisonRow>['columns'] = [
  { title: '指标', dataIndex: 'label', key: 'label', width: 160 },
  { title: '本期', dataIndex: 'current', key: 'current' },
  { title: '上期', dataIndex: 'previous', key: 'previous' },
  {
    title: '变化',
    dataIndex: 'deltaText',
    key: 'deltaText',
    render: (value: string, row) => (
      <Tag color={TREND_LABELS[row.trend].color}>
        {value}（{TREND_LABELS[row.trend].text}）
      </Tag>
    ),
  },
]

/** 环比对比：本期与上期等长区间，指标口径一致。 */
export function ComparePanel({ rows, loading, previousRange }: ComparePanelProps) {
  return (
    <Table<ComparisonRow>
      size="small"
      rowKey="key"
      columns={columns}
      dataSource={rows}
      loading={loading}
      pagination={false}
      locale={{
        emptyText: previousRange
          ? `上期 ${previousRange.from} ~ ${previousRange.to} 暂无数据`
          : '暂无可对比数据',
      }}
    />
  )
}
