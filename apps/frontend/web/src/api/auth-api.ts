import axios from 'axios'
import type { AxiosError, AxiosInstance } from 'axios'
import { AUTH_CLIENT_HEADER_NAME, AUTH_CLIENT_HEADER_VALUE } from '@3d-studio/shared'
import type {
  ApiErrorBody,
  ApiResponse,
  AuthCredentials,
  AuthTokenResponse,
  AuthUser,
} from '@3d-studio/shared'
import { ApiRequestError } from '@/api/errors'
import { normalizeBaseUrl } from '@/api/url'
import {
  AUTH_LOGIN_PATH,
  AUTH_LOGOUT_PATH,
  AUTH_ME_PATH,
  AUTH_REFRESH_PATH,
  AUTH_REGISTER_PATH,
} from '@/api/constant'
import { DEFAULT_AUTH_BASE_URL, REQUEST_TIMEOUT_MS } from '@/constant'

/** 认证服务客户端：只与认证服务通信，凭证只走 HttpOnly Refresh Cookie。 */
export const authClient: AxiosInstance = axios.create({
  baseURL: normalizeBaseUrl(import.meta.env.VITE_AUTH_BASE_URL, DEFAULT_AUTH_BASE_URL),
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    [AUTH_CLIENT_HEADER_NAME]: AUTH_CLIENT_HEADER_VALUE,
  },
  withCredentials: true,
})

function isApiEnvelope(body: unknown): body is ApiResponse<unknown> {
  return (
    typeof body === 'object' && body !== null && 'data' in body && 'msg' in body && 'code' in body
  )
}

authClient.interceptors.response.use(
  (response) => {
    if (isApiEnvelope(response.data)) {
      response.data = response.data.data
    }
    return response
  },
  (error: AxiosError<ApiErrorBody>) => Promise.reject(ApiRequestError.fromAxios(error)),
)

export async function requestLogin(credentials: AuthCredentials): Promise<AuthTokenResponse> {
  const { data } = await authClient.post<AuthTokenResponse>(AUTH_LOGIN_PATH, credentials)
  return data
}

export async function requestRegister(credentials: AuthCredentials): Promise<AuthTokenResponse> {
  const { data } = await authClient.post<AuthTokenResponse>(AUTH_REGISTER_PATH, credentials)
  return data
}

export async function requestRefresh(): Promise<AuthTokenResponse> {
  const { data } = await authClient.post<AuthTokenResponse>(AUTH_REFRESH_PATH)
  return data
}

export async function requestLogout(): Promise<void> {
  await authClient.post(AUTH_LOGOUT_PATH)
}

export async function requestCurrentUser(): Promise<AuthUser> {
  const { data } = await authClient.get<AuthUser>(AUTH_ME_PATH)
  return data
}
