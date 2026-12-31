import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import {
  AUTH_BROADCAST_CHANNEL,
  AUTH_BROADCAST_LOGIN,
  AUTH_BROADCAST_LOGOUT,
  AUTH_BROADCAST_SESSION,
} from '@3d-studio/shared'
import type {
  AuthBroadcastMessage,
  AuthCredentials,
  AuthTokenResponse,
  AuthUser,
} from '@3d-studio/shared'
import { requestLogin, requestLogout, requestRegister } from '@/api/auth-api'
import {
  refreshAccessToken,
  setAccessToken,
  setSessionListener,
  setUnauthorizedListener,
} from '@/api/http'
import { ApiRequestError, describeError } from '@/api/errors'
import {
  MESSAGE_SESSION_EXPIRED,
  MIN_TOKEN_REFRESH_DELAY_MS,
  SESSION_PROBE_MIN_INTERVAL_MS,
  TOKEN_REFRESH_AHEAD_MS,
} from '@/constant'
import type { AuthStatus } from '@/types'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const status = ref<AuthStatus>('initializing')
  const errorMessage = ref('')
  const isSubmitting = ref(false)
  const isAuthenticated = computed(() => status.value === 'authenticated' && user.value !== null)

  /** 当前 Access Token 的到期时间戳（毫秒），用于安排静默刷新。 */
  let expiresAtMs = 0
  let refreshTimer: ReturnType<typeof setTimeout> | null = null

  function clearRefreshTimer(): void {
    if (refreshTimer !== null) {
      clearTimeout(refreshTimer)
      refreshTimer = null
    }
  }

  function scheduleRefresh(expiresInSeconds: number): void {
    clearRefreshTimer()
    const delay = Math.max(
      MIN_TOKEN_REFRESH_DELAY_MS,
      expiresInSeconds * 1000 - TOKEN_REFRESH_AHEAD_MS,
    )
    refreshTimer = setTimeout(() => {
      void runSilentRefresh()
    }, delay)
  }

  /** 会话就绪：写入 Token、用户信息，并按 expiresIn 安排下一次静默刷新。 */
  function applySession(session: AuthTokenResponse): void {
    setAccessToken(session.accessToken)
    user.value = session.user
    status.value = 'authenticated'
    errorMessage.value = ''
    expiresAtMs = Date.now() + session.expiresIn * 1000
    scheduleRefresh(session.expiresIn)
    broadcast({ type: AUTH_BROADCAST_SESSION, expiresAt: expiresAtMs })
  }

  function clearSession(): void {
    clearRefreshTimer()
    expiresAtMs = 0
    setAccessToken(null)
    user.value = null
  }

  function isUnauthorizedError(error: unknown): boolean {
    return error instanceof ApiRequestError && (error.status === 401 || error.status === 403)
  }

  /** 静默刷新：成功由 sessionListener 落到 applySession；网络异常保留登录态并稍后重试。 */
  async function runSilentRefresh(): Promise<void> {
    try {
      await refreshAccessToken()
    } catch (error) {
      if (isUnauthorizedError(error)) {
        handleUnauthorized()
        return
      }
      errorMessage.value = describeError(error)
      scheduleRefresh(MIN_TOKEN_REFRESH_DELAY_MS / 1000)
    }
  }

  function handleUnauthorized(): void {
    clearSession()
    status.value = 'anonymous'
    errorMessage.value = MESSAGE_SESSION_EXPIRED
  }

  async function restoreSession(): Promise<void> {
    status.value = 'initializing'
    errorMessage.value = ''
    try {
      const session = await refreshAccessToken()
      applySession(session)
    } catch (error) {
      clearSession()
      if (isUnauthorizedError(error)) {
        status.value = 'anonymous'
        return
      }
      status.value = 'error'
      errorMessage.value = describeError(error)
    }
  }

  async function authenticate(
    credentials: AuthCredentials,
    action: typeof requestLogin | typeof requestRegister,
  ): Promise<void> {
    isSubmitting.value = true
    errorMessage.value = ''
    try {
      applySession(await action(credentials))
      broadcast({ type: AUTH_BROADCAST_LOGIN })
    } catch (error) {
      errorMessage.value = describeError(error)
      if (!user.value) {
        status.value = 'anonymous'
      }
    } finally {
      isSubmitting.value = false
    }
  }

  function signIn(credentials: AuthCredentials): Promise<void> {
    return authenticate(credentials, requestLogin)
  }

  function signUp(credentials: AuthCredentials): Promise<void> {
    return authenticate(credentials, requestRegister)
  }

  async function signOut(): Promise<void> {
    isSubmitting.value = true
    errorMessage.value = ''
    try {
      await requestLogout()
      clearSession()
      status.value = 'anonymous'
      broadcast({ type: AUTH_BROADCAST_LOGOUT })
    } catch (error) {
      if (isUnauthorizedError(error)) {
        handleUnauthorized()
        broadcast({ type: AUTH_BROADCAST_LOGOUT })
      } else {
        errorMessage.value = describeError(error)
      }
    } finally {
      isSubmitting.value = false
    }
  }

  let channel: BroadcastChannel | null = null
  let lastProbeAt = 0

  function broadcast(message: AuthBroadcastMessage): void {
    channel?.postMessage(message)
  }

  /** 到期时间被其它标签页刷新后，只重排本地定时器，不重复请求认证服务。 */
  function resyncRefreshTimer(nextExpiresAtMs: number): void {
    if (status.value !== 'authenticated') {
      return
    }
    expiresAtMs = nextExpiresAtMs
    scheduleRefresh(Math.max(1, (nextExpiresAtMs - Date.now()) / 1000))
  }

  /** 其它标签页登录：用共享的 Refresh Cookie 换取本标签页的 Access Token；登出则同步清理。 */
  function handleBroadcast(event: MessageEvent<AuthBroadcastMessage>): void {
    const message = event.data
    if (message.type === AUTH_BROADCAST_LOGIN) {
      void restoreSession()
      return
    }
    if (message.type === AUTH_BROADCAST_LOGOUT) {
      clearSession()
      status.value = 'anonymous'
      return
    }
    resyncRefreshTimer(message.expiresAt)
  }

  /**
   * 匿名状态下被唤醒时静默探测共享 Cookie：
   * 用于感知监控大屏刚完成的登录（跨端口无法通过 BroadcastChannel 通知）。
   */
  async function probeSession(): Promise<void> {
    // 只在没有登录态时探测：error 态（启动时网络失败）也允许借这次唤醒恢复。
    if (status.value === 'authenticated' || status.value === 'initializing') {
      return
    }
    const now = Date.now()
    if (now - lastProbeAt < SESSION_PROBE_MIN_INTERVAL_MS) {
      return
    }
    lastProbeAt = now
    try {
      applySession(await refreshAccessToken())
    } catch (error) {
      if (!isUnauthorizedError(error)) {
        errorMessage.value = describeError(error)
      }
    }
  }

  /**
   * 标签页重新可见或获得焦点：
   * 已登录时补一次到期检查（后台定时器可能被节流），未登录时探测另一端登录。
   */
  function handleWake(): void {
    if (document.visibilityState !== 'visible') {
      return
    }
    if (status.value === 'authenticated') {
      if (Date.now() >= expiresAtMs - TOKEN_REFRESH_AHEAD_MS) {
        void runSilentRefresh()
      }
      return
    }
    void probeSession()
  }

  if (typeof window !== 'undefined') {
    channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL)
    channel.addEventListener('message', handleBroadcast)
    setSessionListener(applySession)
    setUnauthorizedListener(handleUnauthorized)
    document.addEventListener('visibilitychange', handleWake)
    window.addEventListener('focus', handleWake)
  }

  return {
    user,
    status,
    errorMessage,
    isSubmitting,
    isAuthenticated,
    restoreSession,
    signIn,
    signUp,
    signOut,
  }
})
