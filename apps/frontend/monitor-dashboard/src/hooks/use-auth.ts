import { useCallback, useEffect, useRef, useState } from 'react'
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
import { AuthRequestError, requestLogin, requestLogout } from '@/api/auth-client'
import { getAccessToken, refreshAccessToken, setAccessToken } from '@/api/token'
import {
  MESSAGE_AUTH_UNREACHABLE,
  MESSAGE_SESSION_EXPIRED,
  MIN_TOKEN_REFRESH_DELAY_MS,
  SESSION_PROBE_MIN_INTERVAL_MS,
  TOKEN_REFRESH_AHEAD_MS,
} from '@/constants'
import type { AuthStatus, MonitorAuthApi } from '@/types'

/** 只有 401/403 才代表登录态失效；网络异常不能把用户踢下线。 */
function isAuthFailure(error: unknown): boolean {
  return error instanceof AuthRequestError && (error.status === 401 || error.status === 403)
}

function describeAuthError(error: unknown): string {
  return error instanceof Error && error.message ? error.message : MESSAGE_AUTH_UNREACHABLE
}

/**
 * 大屏登录态：与建模工作区共享 Refresh Cookie，Access Token 只留在内存。
 *
 * 进入页面先尝试静默刷新恢复会话（大屏与 web 同域时无需重新登录），
 * 之后按 expiresIn 提前刷新；刷新失败（401/403）才退回登录页。
 */
export function useAuth(): MonitorAuthApi {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [status, setStatus] = useState<AuthStatus>('initializing')
  const [errorMessage, setErrorMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const expiresAtRef = useRef(0)
  const channelRef = useRef<BroadcastChannel | null>(null)
  /** applySession 与定时刷新互相引用，用 ref 打断循环依赖。 */
  const applySessionRef = useRef<(session: AuthTokenResponse) => void>(() => {})
  const runSilentRefreshRef = useRef<() => void>(() => {})
  const startedRef = useRef(false)
  const lastProbeAtRef = useRef(0)

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const clearSession = useCallback(() => {
    clearTimer()
    expiresAtRef.current = 0
    setAccessToken(null)
    setUser(null)
  }, [clearTimer])

  const runSilentRefresh = useCallback(async () => {
    try {
      applySessionRef.current(await refreshAccessToken())
    } catch (error) {
      if (isAuthFailure(error)) {
        clearSession()
        setStatus('anonymous')
        setErrorMessage(MESSAGE_SESSION_EXPIRED)
        return
      }
      setErrorMessage(describeAuthError(error))
      clearTimer()
      timerRef.current = setTimeout(() => runSilentRefreshRef.current(), MIN_TOKEN_REFRESH_DELAY_MS)
    }
  }, [clearSession, clearTimer])

  const scheduleRefresh = useCallback(
    (expiresInSeconds: number) => {
      clearTimer()
      const delay = Math.max(
        MIN_TOKEN_REFRESH_DELAY_MS,
        expiresInSeconds * 1000 - TOKEN_REFRESH_AHEAD_MS,
      )
      timerRef.current = setTimeout(() => runSilentRefreshRef.current(), delay)
    },
    [clearTimer],
  )

  const applySession = useCallback(
    (session: AuthTokenResponse) => {
      setAccessToken(session.accessToken)
      setUser(session.user)
      setStatus('authenticated')
      setErrorMessage('')
      expiresAtRef.current = Date.now() + session.expiresIn * 1000
      scheduleRefresh(session.expiresIn)
      channelRef.current?.postMessage({
        type: AUTH_BROADCAST_SESSION,
        expiresAt: expiresAtRef.current,
      } satisfies AuthBroadcastMessage)
    },
    [scheduleRefresh],
  )

  /** 其它标签页刷新后只重排本地定时器，不重复请求认证服务。 */
  const resyncRefreshTimer = useCallback(
    (nextExpiresAtMs: number) => {
      expiresAtRef.current = nextExpiresAtMs
      scheduleRefresh(Math.max(1, (nextExpiresAtMs - Date.now()) / 1000))
    },
    [scheduleRefresh],
  )

  const restoreSession = useCallback(async () => {
    setStatus('initializing')
    setErrorMessage('')
    try {
      applySession(await refreshAccessToken())
    } catch (error) {
      clearSession()
      if (isAuthFailure(error)) {
        setStatus('anonymous')
        return
      }
      setStatus('error')
      setErrorMessage(describeAuthError(error))
    }
  }, [applySession, clearSession])

  /**
   * 未登录时被唤醒后静默探测共享 Cookie：
   * 用于感知建模工作区刚完成的登录（跨端口无法通过 BroadcastChannel 通知）。
   */
  const probeSession = useCallback(async () => {
    const now = Date.now()
    if (now - lastProbeAtRef.current < SESSION_PROBE_MIN_INTERVAL_MS) {
      return
    }
    lastProbeAtRef.current = now
    try {
      applySession(await refreshAccessToken())
    } catch (error) {
      if (!isAuthFailure(error)) {
        setErrorMessage(describeAuthError(error))
      }
    }
  }, [applySession])

  const signIn = useCallback(
    async (credentials: AuthCredentials) => {
      setIsSubmitting(true)
      setErrorMessage('')
      try {
        applySession(await requestLogin(credentials))
        channelRef.current?.postMessage({ type: AUTH_BROADCAST_LOGIN })
      } catch (error) {
        setErrorMessage(describeAuthError(error))
        setStatus('anonymous')
      } finally {
        setIsSubmitting(false)
      }
    },
    [applySession],
  )

  const signOut = useCallback(async () => {
    setIsSubmitting(true)
    setErrorMessage('')
    try {
      await requestLogout()
      clearSession()
      setStatus('anonymous')
      channelRef.current?.postMessage({ type: AUTH_BROADCAST_LOGOUT })
    } catch (error) {
      if (isAuthFailure(error)) {
        clearSession()
        setStatus('anonymous')
        channelRef.current?.postMessage({ type: AUTH_BROADCAST_LOGOUT })
      } else {
        setErrorMessage(describeAuthError(error))
      }
    } finally {
      setIsSubmitting(false)
    }
  }, [clearSession])

  useEffect(() => {
    applySessionRef.current = applySession
  }, [applySession])

  useEffect(() => {
    runSilentRefreshRef.current = () => {
      void runSilentRefresh()
    }
  }, [runSilentRefresh])

  useEffect(() => {
    if (startedRef.current) return
    startedRef.current = true
    void restoreSession()
    return clearTimer
  }, [restoreSession, clearTimer])

  // 与建模工作区同步：任一端登录/登出后，另一端无需手动刷新页面。
  useEffect(() => {
    const channel = new BroadcastChannel(AUTH_BROADCAST_CHANNEL)
    channelRef.current = channel
    channel.onmessage = (event: MessageEvent<AuthBroadcastMessage>) => {
      const message = event.data
      if (message.type === AUTH_BROADCAST_LOGIN) {
        void restoreSession()
        return
      }
      if (message.type === AUTH_BROADCAST_LOGOUT) {
        clearSession()
        setStatus('anonymous')
        return
      }
      resyncRefreshTimer(message.expiresAt)
    }
    return () => {
      channel.close()
      channelRef.current = null
    }
  }, [restoreSession, clearSession, resyncRefreshTimer])

  /**
   * 回到前台：已登录时补一次到期检查（后台定时器会被节流），
   * 未登录时探测另一端是否刚登录。
   */
  useEffect(() => {
    function handleWake(): void {
      if (document.visibilityState !== 'visible') return
      if (getAccessToken()) {
        if (Date.now() >= expiresAtRef.current - TOKEN_REFRESH_AHEAD_MS) {
          runSilentRefreshRef.current()
        }
        return
      }
      void probeSession()
    }
    document.addEventListener('visibilitychange', handleWake)
    window.addEventListener('focus', handleWake)
    return () => {
      document.removeEventListener('visibilitychange', handleWake)
      window.removeEventListener('focus', handleWake)
    }
  }, [probeSession])

  return {
    user,
    status,
    isAuthenticated: status === 'authenticated' && user !== null,
    isSubmitting,
    errorMessage,
    signIn,
    signOut,
  }
}
