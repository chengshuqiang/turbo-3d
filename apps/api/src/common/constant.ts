import { DAY_MS } from '@3d-studio/utils'

/** 服务元信息。 */
export const SERVICE_NAME = '3d-studio-api'
export const SERVICE_VERSION = '0.1.0'

/** 配置默认值：未提供环境变量时使用，保证零配置可启动。 */
export const DEFAULT_PORT = 4000
export const DEFAULT_HOST = '127.0.0.1'
export const DEFAULT_NODE_ENV = 'development'
export const DEFAULT_CORS_ORIGIN = 'http://localhost:5173'
export const DEFAULT_DATA_DIR = './data'
export const DEFAULT_DB_FILE_NAME = '3d-studio.db'
export const DEFAULT_LOG_DIR = './logs'
export const DEFAULT_LOG_LEVEL = 'info'
export const DEFAULT_BODY_LIMIT = '1mb'
export const DEFAULT_REQUEST_TIMEOUT_MS = 15_000
export const DEFAULT_TRUST_PROXY_HOPS = 0

/** CORS 预检结果缓存时间（秒）。 */
export const CORS_MAX_AGE_SECONDS = 600

/** 日志文件名与脱敏字段。 */
export const LOG_MAX_FILE_BYTES = 10 * 1024 * 1024
export const LOG_RETENTION_DAYS = 30
export const LOG_CLEANUP_INTERVAL_MS = DAY_MS
export const LOG_TYPES = ['app', 'access', 'error', 'security'] as const
export const LOG_REDACT_PATHS = [
  'req.headers.authorization',
  'req.headers.cookie',
  'res.headers["set-cookie"]',
]

export type LogType = (typeof LOG_TYPES)[number]

/** 请求 ID 响应头，便于把前端报错与后端日志对上。 */
export const REQUEST_ID_HEADER = 'x-request-id'
/** 允许客户端透传的请求 ID 形态，避免超长或含控制字符的值进入日志。 */
export const REQUEST_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/

/** HTTP 状态分段，用于决定请求日志级别。 */
export const HTTP_STATUS_CLIENT_ERROR = 400
export const HTTP_STATUS_SERVER_ERROR = 500

/** 旧 SQLite 迁移参数。 */
export const DB_SCHEMA_VERSION = 3
export const DB_BUSY_TIMEOUT_MS = 5_000
export const AUTH_SESSION_MAX_AGE_MS = 8 * 60 * 60 * 1000
export const AUTH_SESSION_COOKIE_NAME = '3d-studio.sid'
export const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000
export const AUTH_RATE_LIMIT_MAX_REQUESTS = 10
export const BCRYPT_SALT_ROUNDS = 12

/** 进程与网络相关常量。 */
export const SHUTDOWN_TIMEOUT_MS = 10_000
export const KEEP_ALIVE_TIMEOUT_MS = 5_000
export const EXIT_CODE_OK = 0
export const EXIT_CODE_FAILURE = 1
export const HTTP_STATUS_OK = 200
export const HTTP_STATUS_CREATED = 201
export const HTTP_STATUS_NO_CONTENT = 204

/** 路由片段，与 shared 的 API_PREFIX 拼接成最终路径。 */
export const HEALTH_ROUTE = '/health'
export const AUTH_ROUTE = '/auth'
export const PROJECTS_ROUTE = '/projects'
