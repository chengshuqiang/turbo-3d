/** 上报端点：与 monitor-api 的 `POST /api/v1/events` 对齐。 */
export const EVENTS_API_PATH = '/api/v1/events'

/** 批量与队列默认值（与浏览器 SDK 保持一致的上报节奏）。 */
export const DEFAULT_BATCH_SIZE = 20
export const DEFAULT_REPORT_INTERVAL_MS = 10_000
export const DEFAULT_MAX_QUEUE_SIZE = 200
export const MAX_REPORT_INTERVAL_MS = 300_000

/** 慢请求阈值：默认 1000ms，超过后额外上报一条 performance 事件。 */
export const DEFAULT_SLOW_REQUEST_THRESHOLD_MS = 1_000

/** 进程指标采集间隔：默认 60s，避免自身成为噪声源。 */
export const DEFAULT_PROCESS_METRICS_INTERVAL_MS = 60_000

/** 字段长度上限。 */
export const MAX_APP_NAME_LENGTH = 100
export const MAX_APP_ID_LENGTH = 64
export const MAX_ENVIRONMENT_LENGTH = 80
export const MAX_RELEASE_LENGTH = 64
export const MAX_TEXT_LENGTH = 512
export const MAX_ERROR_NAME_LENGTH = 120
export const MAX_ERROR_STACK_LENGTH = 4096
export const MAX_ROUTE_LENGTH = 256
export const MAX_METHOD_LENGTH = 12

/** 事件分类常量：与 `packages/shared` 的 `MonitorCategory` 对应。 */
export const ERROR_CATEGORY = 'js-error' as const
export const API_CATEGORY = 'api' as const
export const PERFORMANCE_CATEGORY = 'performance' as const

/** 事件来源：Node SDK 固定为后端。 */
export const BACKEND_SOURCE = 'backend' as const
