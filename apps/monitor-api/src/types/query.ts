import type { MonitorCategory, MonitorEvent } from './domain.ts'

export interface EventQuery {
  from: string
  to: string
  category?: MonitorCategory
  app?: string
  limit: number
}

export interface EventQueryResult {
  events: MonitorEvent[]
  hasMore: boolean
}
