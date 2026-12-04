import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { AuthCredentials, AuthUser } from '@3d-studio/shared'
import { fetchCsrfToken, fetchCurrentSession, login, logout, register } from '../api/auth-api'
import { AUTH_SESSION_EXPIRED_EVENT, setCsrfToken } from '../api/http'
import { ApiRequestError, describeError } from '../api/errors'

export type AuthStatus = 'initializing' | 'authenticated' | 'anonymous' | 'error'

export const useAuthStore = defineStore('auth', () => {
  const user = ref<AuthUser | null>(null)
  const status = ref<AuthStatus>('initializing')
  const csrfToken = ref<string | null>(null)
  const errorMessage = ref('')
  const isSubmitting = ref(false)
  const isAuthenticated = computed(() => status.value === 'authenticated' && user.value !== null)

  function updateCsrfToken(token: string | null): void {
    csrfToken.value = token
    setCsrfToken(token)
  }

  async function ensureCsrfToken(): Promise<string> {
    if (csrfToken.value) {
      return csrfToken.value
    }
    const token = await fetchCsrfToken()
    updateCsrfToken(token)
    return token
  }

  async function restoreSession(): Promise<void> {
    status.value = 'initializing'
    errorMessage.value = ''
    try {
      updateCsrfToken(await fetchCsrfToken())
      let session
      try {
        session = await fetchCurrentSession()
      } catch (error) {
        if (error instanceof ApiRequestError && error.status === 401) {
          user.value = null
          status.value = 'anonymous'
          return
        }
        throw error
      }
      user.value = session.user
      updateCsrfToken(session.csrfToken)
      status.value = 'authenticated'
    } catch (error) {
      user.value = null
      status.value = 'error'
      errorMessage.value = describeError(error)
    }
  }

  async function authenticate(
    credentials: AuthCredentials,
    action: typeof login | typeof register,
  ): Promise<void> {
    isSubmitting.value = true
    errorMessage.value = ''
    try {
      await ensureCsrfToken()
      const session = await action(credentials)
      user.value = session.user
      updateCsrfToken(session.csrfToken)
      status.value = 'authenticated'
    } catch (error) {
      if (!user.value) {
        status.value = 'anonymous'
      }
      errorMessage.value = describeError(error)
    } finally {
      isSubmitting.value = false
    }
  }

  function signIn(credentials: AuthCredentials): Promise<void> {
    return authenticate(credentials, login)
  }

  function signUp(credentials: AuthCredentials): Promise<void> {
    return authenticate(credentials, register)
  }

  async function signOut(): Promise<void> {
    isSubmitting.value = true
    errorMessage.value = ''
    try {
      await logout()
      user.value = null
      updateCsrfToken(null)
      status.value = 'anonymous'
      await ensureCsrfToken()
    } catch (error) {
      errorMessage.value = describeError(error)
      if (user.value) {
        status.value = 'authenticated'
      } else {
        status.value = 'error'
      }
    } finally {
      isSubmitting.value = false
    }
  }

  function handleSessionExpired(): void {
    user.value = null
    updateCsrfToken(null)
    status.value = 'anonymous'
    errorMessage.value = '登录已过期，请重新登录'
  }

  if (typeof window !== 'undefined') {
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, handleSessionExpired)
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
