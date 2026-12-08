import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { AuthSessionResponse } from '@3d-studio/shared'
import { ApiRequestError } from '../../../src/api/errors'
import { useAuthStore } from '../../../src/stores/use-auth-store'

const authApi = vi.hoisted(() => ({
  fetchCsrfToken: vi.fn(),
  fetchCurrentSession: vi.fn(),
  login: vi.fn(),
  logout: vi.fn(),
  register: vi.fn(),
  setCsrfToken: vi.fn(),
}))

vi.mock('../../../src/api/auth-api', () => ({
  fetchCsrfToken: authApi.fetchCsrfToken,
  fetchCurrentSession: authApi.fetchCurrentSession,
  login: authApi.login,
  logout: authApi.logout,
  register: authApi.register,
}))

vi.mock('../../../src/api/http', () => ({
  AUTH_SESSION_EXPIRED_EVENT: 'session-expired-test',
  setCsrfToken: authApi.setCsrfToken,
}))

const session: AuthSessionResponse = {
  user: {
    id: 'user-1',
    email: 'modeler@example.test',
    createdAt: '2026-01-01T00:00:00.000Z',
  },
  csrfToken: 'authenticated-token',
}

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('restores a server session and keeps its CSRF token in memory', async () => {
    authApi.fetchCsrfToken.mockResolvedValue('anonymous-token')
    authApi.fetchCurrentSession.mockResolvedValue(session)
    const store = useAuthStore()

    await store.restoreSession()

    expect(store.status).toBe('authenticated')
    expect(store.user).toEqual(session.user)
    expect(authApi.setCsrfToken).toHaveBeenLastCalledWith('authenticated-token')
  })

  it('shows the login state when no server session exists', async () => {
    authApi.fetchCsrfToken.mockResolvedValue('anonymous-token')
    authApi.fetchCurrentSession.mockRejectedValue(
      new ApiRequestError({
        message: '请先登录',
        code: 'UNAUTHORIZED',
        status: 401,
      }),
    )
    const store = useAuthStore()

    await store.restoreSession()

    expect(store.status).toBe('anonymous')
    expect(store.user).toBeNull()
    expect(store.errorMessage).toBe('')
  })

  it('keeps login failures in the in-memory auth state', async () => {
    authApi.fetchCsrfToken.mockResolvedValue('anonymous-token')
    authApi.login.mockRejectedValue(
      new ApiRequestError({
        message: '邮箱或密码错误',
        code: 'UNAUTHORIZED',
        status: 401,
      }),
    )
    const store = useAuthStore()
    store.status = 'anonymous'

    await store.signIn({ email: 'modeler@example.test', password: 'wrong-password-123' })

    expect(store.status).toBe('anonymous')
    expect(store.user).toBeNull()
    expect(store.errorMessage).toBe('邮箱或密码错误')
    expect(authApi.setCsrfToken).toHaveBeenLastCalledWith('anonymous-token')
  })
})
