/**
 * 监控领域模型。
 *
 * 字段定义统一放在 `packages/shared`，monitor-api 只在这里转出，
 * 保证 SDK、服务端与监控大屏使用同一份契约。
 */

export type {
  MonitorAggregateBucket,
  MonitorAggregateCount,
  MonitorAggregatePoint,
  MonitorAggregateQuery,
  MonitorAggregateResult,
  MonitorCategory,
  MonitorCustom,
  MonitorCustomValue,
  MonitorDevice,
  MonitorError,
  MonitorEvent,
  MonitorEventQuery,
  MonitorEventQueryResult,
  MonitorMetric,
  MonitorPage,
  MonitorSource,
} from '@3d-studio/shared'
