/**
 * api 层常量：接口路径统一由 `API_PREFIX` 派生，错误码集中维护。
 */

import { API_PREFIX } from '@3d-studio/shared'

/** 项目接口路径前缀。 */
export const PROJECTS_PATH = `${API_PREFIX}/projects`

/** 认证服务接口路径前缀（认证服务独立部署，不使用业务 API 的地址）。 */
export const AUTH_PATH = `${API_PREFIX}/auth`
export const AUTH_LOGIN_PATH = `${AUTH_PATH}/login`
export const AUTH_REGISTER_PATH = `${AUTH_PATH}/register`
export const AUTH_REFRESH_PATH = `${AUTH_PATH}/refresh`
export const AUTH_LOGOUT_PATH = `${AUTH_PATH}/logout`
export const AUTH_ME_PATH = `${AUTH_PATH}/me`

/** 前端本地归一化的网络错误码。 */
export const NETWORK_ERROR_CODE = 'NETWORK_ERROR'

/** 前端本地归一化的超时错误码。 */
export const TIMEOUT_ERROR_CODE = 'TIMEOUT'

/** Axios 的超时错误码。 */
export const TIMEOUT_AXIOS_CODE = 'ECONNABORTED'
