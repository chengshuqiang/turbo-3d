import type {
  MonitorCategory,
  MonitorCustom,
  MonitorError,
  MonitorMetric,
  MonitorPage,
} from '@3d-studio/shared'

/**
 * 事件与页面模型由 `packages/shared` 统一定义，SDK 只负责采集与清洗。
 * `MonitorPage`、`MonitorEvent` 等类型在这里转出，供包内其余模块按就近路径引用。
 */
export type {
  MonitorCategory,
  MonitorCustom,
  MonitorCustomValue,
  MonitorError,
  MonitorEvent,
  MonitorMetric,
  MonitorPage,
  MonitorSource,
} from '@3d-studio/shared'

/** 业务侧手动上报的入参。 */
export interface TrackEvent {
  category: MonitorCategory
  page?: MonitorPage
  durationMs?: number
  statusCode?: number
  success?: boolean
  method?: string
  metric?: MonitorMetric
  error?: MonitorError
  custom?: MonitorCustom
}
