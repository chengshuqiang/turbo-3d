import { useMetricItems } from '../hooks/use-metric-items'
import type { MetricOverviewProps } from '../types'

export function MetricOverview({ summary }: MetricOverviewProps) {
  const items = useMetricItems(summary)

  return (
    <div className="metric-grid">
      {items.map((item) => (
        <div className={`metric-card metric-card-${item.tone ?? 'brand'}`} key={item.label}>
          <span className="metric-label">{item.label}</span>
          <strong className="metric-value">{item.value}</strong>
          <span className="metric-hint">{item.hint}</span>
        </div>
      ))}
    </div>
  )
}
