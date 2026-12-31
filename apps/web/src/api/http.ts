import axios from 'axios'
import type { AxiosError, AxiosInstance, AxiosResponse } from 'axios'
import { API_PREFIX, AUTH_CSRF_HEADER_NAME } from '@3d-studio/shared'
import type { ApiErrorBody, ApiResponse } from '@3d-studio/shared'
import { DEFAULT_API_BASE_URL, REQUEST_TIMEOUT_MS } from '@/constant'
import { ApiRequestError } from '@/api/errors'
import { AUTH_PATH_PREFIX, AUTH_SESSION_EXPIRED_EVENT, SAFE_METHODS } from '@/api/constant'

/**
 * 归一化服务地址。
 *
 * 约定：`VITE_API_BASE_URL` 只填服务地址（如 http://localhost:4000），
 * 版本前缀由 `API_PREFIX` 统一拼接。若配置里已经包含了 `/api/v1`，
 * 这里做一次容错剥离，避免出现 `/api/v1/api/v1/...` 的双重前缀。
 */
export function normalizeBaseUrl(rawValue: string | undefined): string {
  const value = (rawValue ?? DEFAULT_API_BASE_URL).trim()
  const withoutTrailingSlash = value.replace(/\/+$/, '')
  return withoutTrailingSlash.endsWith(API_PREFIX)
    ? withoutTrailingSlash.slice(0, -API_PREFIX.length)
    : withoutTrailingSlash
}

/** 统一 API 客户端：地址与超时集中配置，错误统一归一化。 */
export const httpClient: AxiosInstance = axios.create({
  baseURL: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL),
  timeout: REQUEST_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: true,
})

let csrfToken: string | null = null

/** CSRF token is held only in JavaScript memory and never persisted by the browser. */
export function setCsrfToken(token: string | null): void {
  csrfToken = token
}

httpClient.interceptors.request.use((config) => {
  if (!SAFE_METHODS.has((config.method ?? 'get').toUpperCase()) && csrfToken) {
    config.headers.set(AUTH_CSRF_HEADER_NAME, csrfToken)
  }
  return config
})

/** 统一外壳判定：业务数据、提示与状态码三个字段同时存在。 */
function isApiEnvelope(body: unknown): body is ApiResponse<unknown> {
  return (
    typeof body === 'object' && body !== null && 'data' in body && 'msg' in body && 'code' in body
  )
}

httpClient.interceptors.response.use(
  (response: AxiosResponse) => {
    // 后端 JSON 响应统一为 { data, msg, code }，这里把业务数据解包给调用方；
    // 二进制资源（arraybuffer）不是外壳结构，原样返回。
    if (isApiEnvelope(response.data)) {
      response.data = response.data.data
    }
    return response
  },
  (error: AxiosError<ApiErrorBody>) => {
    if (
      error.response?.status === 401 &&
      !error.config?.url?.includes(AUTH_PATH_PREFIX) &&
      typeof window !== 'undefined'
    ) {
      window.dispatchEvent(new Event(AUTH_SESSION_EXPIRED_EVENT))
    }
    return Promise.reject(ApiRequestError.fromAxios(error))
  },
)
