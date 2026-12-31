import type {
  MonitorAggregateQuery,
  MonitorAggregateResult,
  MonitorEventQuery,
  MonitorEventQueryResult,
} from '@/types/domain'

/** 事件查询：直接复用共享契约，避免前后端各自维护一份参数定义。 */
export type EventQuery = MonitorEventQuery
export type EventQueryResult = MonitorEventQueryResult

/** 聚合查询与响应。 */
export type AggregateQuery = MonitorAggregateQuery
export type AggregateResult = MonitorAggregateResult
