import { DAY_MS } from '@3d-studio/utils'
import type { LogLevel } from '@/types/config'
import type { MonitorCategory, MonitorSource } from '@/types/domain'

/** HTTP 层。 */
export const API_PREFIX = '/api/v1'
export const MONITOR_REQUEST_ID_HEADER = 'x-request-id'
export const DEFAULT_HOST = '127.0.0.1'
export const DEFAULT_PORT = 4010
export const DEFAULT_CORS_ORIGINS = [
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5174',
]
export const MAX_TRACKED_CLIENTS = 10_000

/** 采集与查询限制。 */
export const MIN_QUERY_TOKEN_LENGTH = 32
export const MAX_BATCH_EVENTS = 100
export const MAX_REQUEST_BYTES = 128 * 1024
export const MAX_EVENT_BYTES = 16_384
export const MAX_QUERY_DAYS = 31
export const MAX_QUERY_RESULTS = 500
export const DEFAULT_QUERY_RESULTS = 100
export const DEFAULT_QUERY_WINDOW_MS = 60_000
export const DEFAULT_QUERY_MAX_REQUESTS = 120

/** 聚合查询限制：时间桶数量与单维度分组数量上限。 */
export const MAX_AGGREGATE_BUCKETS = 24 * MAX_QUERY_DAYS
export const MAX_AGGREGATE_GROUPS = 20
export const DEFAULT_AGGREGATE_BUCKET = 'day' as const

/** 慢接口阈值（毫秒）：聚合时用它筛选慢请求排行。 */
export const SLOW_API_THRESHOLD_MS = 1_000

/** 保留与轮转。 */
export const DEFAULT_LOG_MAX_FILE_BYTES = 1_048_576
export const MAX_LOG_FILES_PER_TYPE = 32
export const DEFAULT_DATA_RETENTION_DAYS = 30
export const DEFAULT_LOG_RETENTION_DAYS = 14
export const MAX_RETENTION_DAYS = 365
export const MAX_DAILY_DATA_BYTES = 50 * 1024 * 1024
export const DEFAULT_LOG_LEVEL: LogLevel = 'info'

/** 事件字段上限。 */
export const MAX_EVENT_ID_LENGTH = 128
export const MAX_APP_NAME_LENGTH = 128
export const MAX_APP_ID_LENGTH = 64
export const MAX_ENVIRONMENT_LENGTH = 64
export const MAX_PAGE_TITLE_LENGTH = 512
export const MAX_PAGE_NAME_LENGTH = 120
export const MAX_PAGE_PATH_LENGTH = 2048
export const MAX_PAGE_URL_LENGTH = 2048
export const MAX_ROUTE_NAME_LENGTH = 256
export const MAX_ORIGIN_LENGTH = 512
export const MAX_ERROR_NAME_LENGTH = 256
export const MAX_ERROR_MESSAGE_LENGTH = 2048
export const MAX_ERROR_STACK_LENGTH = 4096
export const MAX_SESSION_ID_LENGTH = 64
export const MAX_TRACE_ID_LENGTH = 64
export const MAX_RELEASE_LENGTH = 64
export const MAX_METRIC_NAME_LENGTH = 128
export const MAX_METRIC_UNIT_LENGTH = 32
export const MAX_METHOD_LENGTH = 16
export const MAX_TIMESTAMP_LENGTH = 40
export const MAX_DURATION_MS = DAY_MS
export const MAX_METRIC_VALUE = 1_000_000_000
export const MAX_REFRESH_COUNT = 1_000_000

/** 自定义属性上限。 */
export const MAX_CUSTOM_PROPERTIES = 20
export const MAX_CUSTOM_KEY_LENGTH = 128
export const MAX_CUSTOM_VALUE_LENGTH = 1024

/** 设备指纹与设备画像字段上限。 */
export const DEVICE_FINGERPRINT_PATTERN = /^[0-9a-f]{16}$/
/** 错误唯一 ID：与 SDK 一致，16 位十六进制散列，用于聚合相同错误。 */
export const ERROR_ID_PATTERN = /^[0-9a-f]{16}$/
export const MAX_DEVICE_USER_AGENT_LENGTH = 256
export const MAX_DEVICE_PLATFORM_LENGTH = 64
export const MAX_DEVICE_LANGUAGE_LENGTH = 32
export const MAX_DEVICE_TIMEZONE_LENGTH = 64
export const MAX_DEVICE_DIMENSION_TEXT_LENGTH = 16
export const MAX_DEVICE_PIXEL_RATIO = 8
export const MAX_DEVICE_COLOR_DEPTH = 64
export const MAX_DEVICE_HARDWARE_CONCURRENCY = 256

export const EVENT_CATEGORIES = [
  'page',
  'route',
  'performance',
  'js-error',
  'resource-error',
  'api',
  'custom',
] as const satisfies readonly MonitorCategory[]

/** 事件来源枚举：前端浏览器 SDK 与后端 Node SDK。 */
export const SOURCE_VALUES = ['frontend', 'backend'] as const satisfies readonly MonitorSource[]

export const LOG_LEVELS = ['info', 'warn', 'error', 'silent'] as const satisfies readonly LogLevel[]
