export const API_PREFIX = '/api/v1'
export const MONITOR_REQUEST_ID_HEADER = 'x-request-id'
export const DEFAULT_HOST = '127.0.0.1'
export const DEFAULT_PORT = 4010
export const DEFAULT_CORS_ORIGINS = ['http://localhost:5173']
export const MIN_QUERY_TOKEN_LENGTH = 32
export const MAX_BATCH_EVENTS = 100
export const MAX_REQUEST_BYTES = 128 * 1024
export const MAX_EVENT_BYTES = 16_384
export const MAX_QUERY_DAYS = 31
export const MAX_QUERY_RESULTS = 500
export const DEFAULT_QUERY_RESULTS = 100
export const DEFAULT_QUERY_WINDOW_MS = 60_000
export const DEFAULT_QUERY_MAX_REQUESTS = 120
export const MAX_TRACKED_CLIENTS = 10_000
export const DEFAULT_LOG_MAX_FILE_BYTES = 1_048_576
export const MAX_LOG_FILES_PER_TYPE = 32
export const DEFAULT_DATA_RETENTION_DAYS = 30
export const DEFAULT_LOG_RETENTION_DAYS = 14
export const MAX_RETENTION_DAYS = 365
export const MAX_DAILY_DATA_BYTES = 50 * 1024 * 1024
export const DEFAULT_LOG_LEVEL = 'info'
export const MAX_CUSTOM_PROPERTIES = 20
export const MAX_CUSTOM_KEY_LENGTH = 128
export const MAX_CUSTOM_VALUE_LENGTH = 1024

export const EVENT_CATEGORIES = [
  'page',
  'route',
  'performance',
  'js-error',
  'resource-error',
  'api',
  'custom',
] as const
