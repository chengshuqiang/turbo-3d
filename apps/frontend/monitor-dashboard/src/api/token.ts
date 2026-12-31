import type { AuthTokenResponse } from '@3d-studio/shared'
import { requestRefresh } from '@/api/auth-client'

/**
 * Access Token 只保存在内存中，不写 Web Storage：
 * 页面刷新后通过共享的 Refresh Cookie 重新换取，脚本读不到长期凭证。
 *
 * 认证服务返回的 accessToken 已带 Bearer 前缀，可直接作为 Authorization 头的值。
 */
let accessToken: string | null = null
let refreshPromise: Promise<AuthTokenResponse> | null = null

export function getAccessToken(): string | null {
  return accessToken
}

export function setAccessToken(token: string | null): void {
  accessToken = token
}

/**
 * 单飞刷新：同一时刻只发一次刷新请求。
 * 多个并发查询同时收到 401 时共用同一个 Promise，避免触发 Refresh Token 重放检测。
 */
export function refreshAccessToken(): Promise<AuthTokenResponse> {
  if (!refreshPromise) {
    refreshPromise = requestRefresh()
      .then((session) => {
        setAccessToken(session.accessToken)
        return session
      })
      .finally(() => {
        refreshPromise = null
      })
  }
  return refreshPromise
}
