import { Spin } from 'antd'
import type { ChartPanelProps } from '@/types'

/** 大屏统一面板：标题 + 说明 + 内容，加载态由面板内部承载。 */
export function ChartPanel({ title, subtitle, extra, loading, children }: ChartPanelProps) {
  return (
    <section className="panel">
      <header className="panel-header">
        <div>
          <h2 className="panel-title">{title}</h2>
          {subtitle ? <p className="panel-subtitle">{subtitle}</p> : null}
        </div>
        {extra}
      </header>
      <Spin spinning={loading ?? false}>
        <div className="panel-body">{children}</div>
      </Spin>
    </section>
  )
}
