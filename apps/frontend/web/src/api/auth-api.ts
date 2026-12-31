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
import {
  AUTH_LOGIN_PATH,
  AUTH_LOGOUT_PATH,
  AUTH_ME_PATH,
  AUTH_REFRESH_PATH,
  AUTH_REGISTER_PATH,
} from '@/api/constant'
import { REQUEST_TIMEOUT_MS } from '@/constant'

/**
 * 认证服务客户端：请求走同源相对路径（/api/v1/auth），凭证只走 HttpOnly Refresh Cookie。
 * 转发规则见 vite 的 server.proxy 与生产反向代理配置。
 */
export const authClient: AxiosInstance = axios.create({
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
