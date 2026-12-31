/**
 * 业务后端接入监控的配置键。
 *
 * 监控配置与业务配置完全分开：这里只读取 `MONITOR_*` 环境变量，
 * 不向业务数据库、业务会话或业务日志目录写入任何监控数据。
 */

/** 开关：默认关闭，避免本地开发向监控服务刷噪声。 */
export const MONITOR_ENABLED_ENV = 'MONITOR_NODE_ENABLED'

/** monitor-api 地址。 */
export const MONITOR_BASE_URL_ENV = 'MONITOR_API_BASE_URL'

export const MONITOR_APP_NAME_ENV = 'MONITOR_APP_NAME'
export const MONITOR_APP_ID_ENV = 'MONITOR_APP_ID'
export const MONITOR_ENVIRONMENT_ENV = 'MONITOR_ENVIRONMENT'
export const MONITOR_RELEASE_ENV = 'MONITOR_RELEASE'
export const MONITOR_SLOW_REQUEST_MS_ENV = 'MONITOR_SLOW_REQUEST_MS'

/** 默认应用标识：与大屏筛选保持一致。 */
export const DEFAULT_MONITOR_APP_NAME = '3d-studio-api'
export const DEFAULT_MONITOR_APP_ID = '3d-studio-api'

/** 慢请求阈值默认 1000ms。 */
export const DEFAULT_SLOW_REQUEST_THRESHOLD_MS = 1_000

/** 视为「开启」的取值。 */
export const TRUTHY_VALUES = new Set(['1', 'true', 'yes', 'on'])
