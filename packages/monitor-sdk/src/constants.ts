import type { MonitorCategory } from './types/event.ts'

/** 批量上报间隔默认值与上限（毫秒）。 */
export const DEFAULT_REPORT_INTERVAL_MS = 10_000
export const MAX_REPORT_INTERVAL_MS = 300_000

/** 单批事件数与本地队列上限。 */
export const DEFAULT_BATCH_SIZE = 20
export const MAX_BATCH_SIZE_LIMIT = 500
export const DEFAULT_MAX_QUEUE_SIZE = 500
export const MAX_QUEUE_SIZE_LIMIT = 10_000

/** API 请求数据本地暂存阈值：攒够这么多条触发一次上报。 */
export const DEFAULT_API_BATCH_SIZE = 10

/** sendBeacon 载荷上限：超过后降级为 XMLHttpRequest。 */
export const MAX_BEACON_PAYLOAD_BYTES = 64 * 1024

/** 会话级错误去重：已上报 errorId 的存储键与容量上限。 */
export const ERROR_DEDUPE_STORAGE_KEY = 'monitor:error-seen'
export const MAX_ERROR_DEDUPE_ENTRIES = 200

/** 错误唯一 ID：散列盐值与长度（与设备指纹一致，16 位十六进制）。 */
export const ERROR_ID_HASH_SEED = '3d-studio:monitor:error:v1'
export const ERROR_ID_LENGTH = 16

/** 上报接口路径，固定由 baseUrl 拼接。 */
export const EVENTS_API_PATH = '/api/v1/events'

/** 刷新判定：卸载时写入标记，下次加载在窗口期内命中即视为刷新。 */
export const PAGE_SESSION_STORAGE_KEY = 'monitor:page-session'
export const REFRESH_DETECTION_WINDOW_MS = 15_000

/** 会话标识：同一标签页会话内稳定，关闭标签页后重置。 */
export const SESSION_ID_STORAGE_KEY = 'monitor:session-id'
export const SESSION_ID_LENGTH = 36

/** 采样豁免分类：错误类事件全量保留，避免采样丢掉关键问题。 */
export const SAMPLE_EXEMPT_CATEGORIES: readonly MonitorCategory[] = ['js-error', 'resource-error']

/** 字段长度上限。 */
export const MAX_TEXT_LENGTH = 256
export const MAX_APP_NAME_LENGTH = 100
export const MAX_APP_ID_LENGTH = 64
export const MAX_ENVIRONMENT_LENGTH = 80
export const MAX_PAGE_NAME_LENGTH = 120
export const MAX_ROUTE_NAME_LENGTH = 100
export const MAX_PATH_SEGMENT_LENGTH = 80
export const MAX_ERROR_NAME_LENGTH = 80
export const MAX_METHOD_LENGTH = 12
export const MAX_METRIC_NAME_LENGTH = 80
export const MAX_METRIC_UNIT_LENGTH = 20
export const MAX_URL_LENGTH = 2048
export const MAX_STACK_LENGTH = 4096
export const MAX_RELEASE_LENGTH = 64
export const MAX_SESSION_ID_LENGTH = 64
export const MAX_TRACE_ID_LENGTH = 64
/** 错误分组只取堆栈首帧，超长部分直接截断。 */
export const MAX_STACK_FRAME_LENGTH = 200

/** 自定义属性条数与键长度上限。 */
export const MAX_CUSTOM_PROPERTIES = 20
export const MAX_CUSTOM_NAME_LENGTH = 80
export const MAX_CUSTOM_KEY_LENGTH = 64

/** 设备指纹：散列盐值（非密钥，仅避免与其他站点的同名散列直接对齐）。 */
export const FINGERPRINT_HASH_SEED = '3d-studio:monitor:device:v1'
/** 设备指纹长度：FNV-1a 64 位散列输出 16 位十六进制。 */
export const DEVICE_FINGERPRINT_LENGTH = 16
/** 设备画像字段上限。 */
export const MAX_DEVICE_USER_AGENT_LENGTH = 256
export const MAX_DEVICE_PLATFORM_LENGTH = 64
export const MAX_DEVICE_LANGUAGE_LENGTH = 32
export const MAX_DEVICE_TIMEZONE_LENGTH = 64
export const MAX_DEVICE_DIMENSION = 100_000
export const MAX_DEVICE_PIXEL_RATIO = 8
export const MAX_DEVICE_COLOR_DEPTH = 64
export const MAX_DEVICE_HARDWARE_CONCURRENCY = 256

/** 动态路径参数识别：长随机串视为 ID 并脱敏。 */
export const MIN_DYNAMIC_PATH_ID_LENGTH = 24
export const DYNAMIC_PATH_ID = new RegExp(`^[A-Za-z0-9_-]{${MIN_DYNAMIC_PATH_ID_LENGTH},}$`)

/** 首屏性能指标：导航计时字段到指标名的映射。 */
export const PERFORMANCE_METRICS = [
  { name: 'domContentLoaded', field: 'domContentLoadedEventEnd' },
  { name: 'load', field: 'loadEventEnd' },
] as const

/** 隐私脱敏规则，命中即丢弃或替换。 */
export const SECRET_KEY =
  /(?:authorization|cookie|csrf|password|passwd|secret|session|token|credential|auth|email|phone|user.?id|form|body|header)/i
export const SECRET_ASSIGNMENT =
  /\b(authorization|cookie|csrf(?:token)?|password|passwd|secret|session(?:id)?|token|access[_-]?key|api[_-]?key)\b\s*[:=]\s*(['"]?)[^\s,'"&;]+/gi
export const BEARER = /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi
export const URL_WITH_QUERY = /\b(https?:\/\/[^\s?#]+)[?#][^\s]*/gi
export const QUERY_OR_HASH = /([^\s"'<>?#]+)[?#][^\s"'<>]*/g
export const EMAIL = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi
export const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi
export const LONG_IDENTIFIER = /\b[A-Za-z0-9_-]{32,}\b/g
