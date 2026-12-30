import { ChartPanel } from '@/components/ChartPanel'
import { ErrorEventTable } from '@/components/ErrorEventTable'
import { ERROR_PAGE_META } from '@/constants'
import type { ErrorPageProps } from '@/types'

/** 前后端错误分页：同一张错误表按事件 source 过滤，点击行查看高亮堆栈。 */
export function ErrorPage({ source, rows, loading, onSelect }: ErrorPageProps) {
  const meta = ERROR_PAGE_META[source === 'backend' ? 'backend-errors' : 'frontend-errors']
  return (
    <div className="panel-grid panel-grid--single">
      <ChartPanel
        title={meta.title}
        subtitle={`${meta.subtitle}（共 ${rows.length} 条）`}
        loading={loading}
      >
        <ErrorEventTable rows={rows} onSelect={onSelect} />
      </ChartPanel>
    </div>
  )
}
