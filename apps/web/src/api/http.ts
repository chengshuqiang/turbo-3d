import axios from 'axios'
import type { AxiosError, AxiosInstance } from 'axios'
import { API_PREFIX } from '@3d-studio/shared'
import type { ApiErrorBody } from '@3d-studio/shared'
import { DEFAULT_API_BASE_URL, REQUEST_TIMEOUT_MS } from '../constant'
import { ApiRequestError } from './errors'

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
})

httpClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiErrorBody>) => Promise.reject(ApiRequestError.fromAxios(error)),
)
