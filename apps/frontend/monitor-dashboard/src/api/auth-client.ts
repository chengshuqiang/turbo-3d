import { AUTH_CLIENT_HEADER_NAME, AUTH_CLIENT_HEADER_VALUE } from '@3d-studio/shared'
import type { ApiResponse, AuthCredentials, AuthTokenResponse } from '@3d-studio/shared'
import {
  AUTH_LOGIN_PATH,
  AUTH_LOGOUT_PATH,
  AUTH_REFRESH_PATH,
  DEFAULT_AUTH_BASE_URL,
} from '@/constants'

/**
 * 认证服务客户端。
 *
 * 只与认证服务通信：Access Token 在响应体里返回，Refresh Token 走 HttpOnly Cookie，
 * 因此所有请求都必须带 credentials: 'include' 才能让浏览器携带/写入 Cookie。
 */
export class AuthRequestError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message)
    this.name = 'AuthRequestError'
  }
}

const authBaseUrl = DEFAULT_AUTH_BASE_URL.replace(/\/+$/, '')

async function request<T>(path: string, init: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${authBaseUrl}${path}`, {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        [AUTH_CLIENT_HEADER_NAME]: AUTH_CLIENT_HEADER_VALUE,
      },
      ...init,
    })
  } catch {
    throw new AuthRequestError(0, '无法连接认证服务：请确认 auth 服务已启动')
  }

  const body = (await response.json().catch(() => null)) as ApiResponse<T> | null
  if (!response.ok) {
    throw new AuthRequestError(
      response.status,
      body?.msg ?? `认证请求失败（HTTP ${response.status}）`,
    )
  }
  if (!body) {
    throw new AuthRequestError(response.status, '认证服务返回了无法解析的响应')
  }
  return body.data
}

export function requestLogin(credentials: AuthCredentials): Promise<AuthTokenResponse> {
  return request<AuthTokenResponse>(AUTH_LOGIN_PATH, {
    method: 'POST',
    body: JSON.stringify(credentials),
  })
}

/** 用共享的 Refresh Cookie 换取新的 Access Token（刷新时会轮换 Refresh Token）。 */
export function requestRefresh(): Promise<AuthTokenResponse> {
  return request<AuthTokenResponse>(AUTH_REFRESH_PATH, { method: 'POST' })
}

export async function requestLogout(): Promise<void> {
  await request<null>(AUTH_LOGOUT_PATH, { method: 'POST' })
}
