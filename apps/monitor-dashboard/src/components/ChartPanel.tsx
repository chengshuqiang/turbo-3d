import type { ReactNode } from 'react'

interface ChartPanelProps {
  title: string
  subtitle?: string
  extra?: ReactNode
  children: ReactNode
}

/** 大屏统一面板：标题 + 说明 + 内容。 */
export function ChartPanel({ title, subtitle, extra, children }: ChartPanelProps) {
  return (
    <section className="panel">
      <header className="panel-header">
        <div>
          <h2 className="panel-title">{title}</h2>
          {subtitle ? <p className="panel-subtitle">{subtitle}</p> : null}
        </div>
        {extra}
      </header>
      <div className="panel-body">{children}</div>
    </section>
  )
}
