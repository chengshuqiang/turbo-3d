import { Table, Tag } from 'antd'
import type { TableProps } from 'antd'
import { SOURCE_LABELS } from '@/constants'
import type { ErrorEventTableProps, ErrorRow } from '@/types'
import { formatDateTime } from '@3d-studio/utils'

const columns: TableProps<ErrorRow>['columns'] = [
  {
    title: '时间',
    dataIndex: 'timestamp',
    key: 'timestamp',
    width: 170,
    render: (value: string) => formatDateTime(value),
  },
  {
    title: '来源',
    dataIndex: 'source',
    key: 'source',
    width: 90,
    render: (value: ErrorRow['source']) => (
      <Tag color={value === 'backend' ? 'blue' : 'geekblue'}>{SOURCE_LABELS[value]}</Tag>
    ),
  },
  {
    title: '分类',
    dataIndex: 'category',
    key: 'category',
    width: 100,
    render: (value: string) => <Tag color={value === '资源异常' ? 'gold' : 'red'}>{value}</Tag>,
  },
  {
    title: '错误名',
    dataIndex: 'name',
    key: 'name',
    width: 180,
    render: (value: string) => <span className="cell-strong">{value}</span>,
  },
  { title: '错误信息', dataIndex: 'message', key: 'message', ellipsis: true },
  { title: '页面', dataIndex: 'page', key: 'page', width: 160, ellipsis: true },
  { title: '应用', dataIndex: 'app', key: 'app', width: 150 },
  {
    title: '堆栈',
    dataIndex: 'stack',
    key: 'stack',
    width: 80,
    render: (value: string | undefined) =>
      value ? <Tag color="default">查看</Tag> : <span className="stack-empty">-</span>,
  },
]

export function ErrorEventTable({ rows, onSelect }: ErrorEventTableProps) {
  return (
    <Table<ErrorRow>
      size="small"
      rowKey="key"
      columns={columns}
      dataSource={rows}
      pagination={false}
      scroll={{ x: 1100, y: 360 }}
      locale={{ emptyText: '当前区间没有错误事件' }}
      onRow={(row) => ({
        onClick: () => onSelect(row),
        className: 'row-clickable',
      })}
    />
  )
}
