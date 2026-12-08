export const DEFAULT_FLUSH_INTERVAL_MS = 10_000
export const DEFAULT_BATCH_SIZE = 20
export const DEFAULT_MAX_QUEUE_SIZE = 500
export const MAX_FLUSH_INTERVAL_MS = 300_000
export const MAX_QUEUE_SIZE_LIMIT = 10_000
export const MAX_BATCH_SIZE_LIMIT = 500
export const MAX_TEXT_LENGTH = 256
export const MAX_CUSTOM_PROPERTIES = 20
export const MAX_CUSTOM_NAME_LENGTH = 80
export const MAX_CUSTOM_KEY_LENGTH = 64
export const MAX_APPLICATION_LENGTH = 100
export const MAX_ENVIRONMENT_LENGTH = 80
export const MAX_ERROR_NAME_LENGTH = 80
export const MAX_ROUTE_NAME_LENGTH = 100
export const MAX_PATH_SEGMENT_LENGTH = 80
export const MAX_METHOD_LENGTH = 12
export const MAX_METRIC_NAME_LENGTH = 80
export const MAX_METRIC_UNIT_LENGTH = 20
export const MIN_DYNAMIC_PATH_ID_LENGTH = 24
export const DYNAMIC_PATH_ID = new RegExp(`^[A-Za-z0-9_-]{${MIN_DYNAMIC_PATH_ID_LENGTH},}$`)

export const PERFORMANCE_METRICS = [
  { name: 'domContentLoaded', field: 'domContentLoadedEventEnd' },
  { name: 'load', field: 'loadEventEnd' },
] as const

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
