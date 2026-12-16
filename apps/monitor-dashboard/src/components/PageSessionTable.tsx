import { Table, Tag } from 'antd'
import type { TableProps } from 'antd'
import type { PageSessionRow, PageSessionTableProps } from '../types'
import { formatCount, formatDateTime, formatDuration } from '@3d-studio/utils'

const columns: TableProps<PageSessionRow>['columns'] = [
  {
    title: '页面',
    dataIndex: 'name',
    key: 'name',
    width: 220,
    render: (name: string, row) => (
      <div className="cell-stack">
        <span className="cell-strong">{name}</span>
        <span className="cell-sub">{row.path || '-'}</span>
      </div>
    ),
  },
  {
    title: '进入时间',
    dataIndex: 'enteredAt',
    key: 'enteredAt',
    width: 180,
    render: (value?: string) => formatDateTime(value),
  },
  {
    title: '离开时间',
    dataIndex: 'leftAt',
    key: 'leftAt',
    width: 180,
    render: (value?: string) => formatDateTime(value),
  },
  {
    title: '刷新时间',
    dataIndex: 'refreshAt',
    key: 'refreshAt',
    width: 180,
    render: (value?: string) => formatDateTime(value),
  },
  {
    title: '刷新次数',
    dataIndex: 'refreshCount',
    key: 'refreshCount',
    width: 100,
    render: (value: number) =>
      value > 0 ? <Tag color="orange">{value}</Tag> : <span className="cell-sub">0</span>,
  },
  {
    title: '平均停留',
    dataIndex: 'avgDurationMs',
    key: 'avgDurationMs',
    width: 120,
    render: (value: number) => formatDuration(value),
  },
  {
    title: '访问次数',
    dataIndex: 'visits',
    key: 'visits',
    width: 100,
    render: (value: number) => formatCount(value),
  },
]

export function PageSessionTable({ rows }: PageSessionTableProps) {
  return (
    <Table<PageSessionRow>
      size="small"
      rowKey="key"
      columns={columns}
      dataSource={rows}
      pagination={false}
      scroll={{ x: 1080, y: 320 }}
      locale={{ emptyText: '当前区间没有页面生命周期事件' }}
    />
  )
}
