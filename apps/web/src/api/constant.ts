/**
 * api 层常量：接口路径统一由 `API_PREFIX` 派生，错误码与会话事件名集中维护。
 */

import { API_PREFIX } from '@3d-studio/shared'

/** 项目接口路径前缀。 */
export const PROJECTS_PATH = `${API_PREFIX}/projects`

/** 认证接口路径前缀。 */
export const AUTH_PATH = `${API_PREFIX}/auth`

/** 认证接口路径前缀（带尾斜杠），用于拦截器识别认证接口。 */
export const AUTH_PATH_PREFIX = `${AUTH_PATH}/`

/** 不携带 CSRF token 的安全请求方法。 */
export const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** 会话过期广播事件名。 */
export const AUTH_SESSION_EXPIRED_EVENT = '3d-studio:session-expired'

/** 前端本地归一化的网络错误码。 */
export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'

/** 前端本地归一化的超时错误码。 */
export const TIMEOUT_ERROR_CODE = 'TIMEOUT'

/** Axios 的超时错误码。 */
export const TIMEOUT_AXIOS_CODE = 'ECONNABORTED'
