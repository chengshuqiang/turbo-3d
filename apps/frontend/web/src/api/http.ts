import axios from 'axios'
import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { AUTH_ACCESS_TOKEN_HEADER_NAME } from '@3d-studio/shared'
import type { ApiErrorBody, ApiResponse, AuthTokenResponse } from '@3d-studio/shared'
import { DEFAULT_API_BASE_URL, REQUEST_TIMEOUT_MS } from '@/constant'
import { ApiRequestError } from '@/api/errors'
import { requestRefresh } from '@/api/auth-api'
import { normalizeBaseUrl } from '@/api/url'

/** 重试标记：同一次请求只允许刷新并重放一次，避免死循环。 */
interface RetryableConfig extends InternalAxiosRequestConfig {
  retried?: boolean
}

/** 统一 API 客户端：地址与超时集中配置，错误统一归一化。 */
export const httpClient: AxiosInstance = axios.create({
  baseURL: normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL, DEFAULT_API_BASE_URL),
  timeout: REQUEST_TIMEOUT_MS,
  headers: { 'Content-Type': 'application/json' },
})

/** Access Token 只保存在内存中，不写 Web Storage。 */
let accessToken: string | null = null

export function setAccessToken(token: string | null): void {
  accessToken = token
}

type SessionListener = (session: AuthTokenResponse) => void
let sessionListener: SessionListener | null = null
export function setSessionListener(listener: SessionListener | null): void {
  sessionListener = listener
}

let unauthorizedListener: (() => void) | null = null
export function setUnauthorizedListener(listener: (() => void) | null): void {
  unauthorizedListener = listener
}

httpClient.interceptors.request.use((config) => {
  if (accessToken) {
    config.headers.set(AUTH_ACCESS_TOKEN_HEADER_NAME, accessToken)
  }
  return config
})

/** 统一外壳判定：业务数据、提示与状态码三个字段同时存在。 */
function isApiEnvelope(body: unknown): body is ApiResponse<unknown> {
  return (
    typeof body === 'object' && body !== null && 'data' in body && 'msg' in body && 'code' in body
  )
}

let refreshPromise: Promise<AuthTokenResponse> | null = null

/**
 * 单飞刷新：同一时刻只发一次刷新请求，其余调用复用同一个 Promise。
 * 成功后写入新 Token 并通知订阅者；失败直接抛出，由调用方区分 401 与网络错误。
 */
export function refreshAccessToken(): Promise<AuthTokenResponse> {
  if (!refreshPromise) {
    refreshPromise = requestRefresh()
      .then((session) => {
        setAccessToken(session.accessToken)
        sessionListener?.(session)
        return session
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}

/** 判断是否为“登录态失效”类错误（401/403）；网络错误不触发登出。 */
function isUnauthorizedError(error: unknown): boolean {
  return error instanceof ApiRequestError && (error.status === 401 || error.status === 403)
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
  async (error: AxiosError<ApiErrorBody>) => {
    const config = error.config as RetryableConfig | undefined
    if (error.response?.status === 401 && config && !config.retried) {
      config.retried = true
      try {
        const session = await refreshAccessToken()
        config.headers.set(AUTH_ACCESS_TOKEN_HEADER_NAME, session.accessToken)
        return await httpClient.request(config)
      } catch (refreshError) {
        if (isUnauthorizedError(refreshError)) {
          unauthorizedListener?.()
        }
        return Promise.reject(ApiRequestError.fromAxios(error))
      }
    }
    if (error.response?.status === 401) {
      unauthorizedListener?.()
    }
    return Promise.reject(ApiRequestError.fromAxios(error))
  },
)
