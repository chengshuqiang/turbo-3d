import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import type { AuthTokenResponse } from '@3d-studio/shared'
import { ApiRequestError } from '@/api/errors'
import { refreshAccessToken, setSessionListener, setUnauthorizedListener } from '@/api/http'
import { requestLogin, requestLogout, requestRegister } from '@/api/auth-api'
import { MESSAGE_SESSION_EXPIRED } from '@/constant'
import { useAuthStore } from '@/stores/use-auth-store'

vi.mock('@/api/auth-api', () => ({
  requestLogin: vi.fn(),
  requestRegister: vi.fn(),
  requestLogout: vi.fn(),
  requestRefresh: vi.fn(),
}))

vi.mock('@/api/http', () => ({
  refreshAccessToken: vi.fn(),
  setAccessToken: vi.fn(),
  setSessionListener: vi.fn(),
  setUnauthorizedListener: vi.fn(),
}))

const refreshMock = vi.mocked(refreshAccessToken)
const loginMock = vi.mocked(requestLogin)
const logoutMock = vi.mocked(requestLogout)
const registerMock = vi.mocked(requestRegister)

const session: AuthTokenResponse = {
  user: { id: 'user-1', email: 'modeler@example.test', createdAt: '2026-01-01T00:00:00.000Z' },
  accessToken: 'Bearer access-token',
  expiresIn: 1800,
}

function unauthorized(): ApiRequestError {
  return new ApiRequestError({ message: '请先登录', code: 401, status: 401 })
}

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    vi.mocked(setSessionListener).mockClear()
    vi.mocked(setUnauthorizedListener).mockClear()
  })

  it('用共享的 Refresh Cookie 恢复登录态', async () => {
    refreshMock.mockResolvedValue(session)
    const store = useAuthStore()

    await store.restoreSession()

    expect(store.status).toBe('authenticated')
    expect(store.user).toEqual(session.user)
    expect(store.isAuthenticated).toBe(true)
  })

  it('没有可用的 Refresh Cookie 时进入未登录态且不提示错误', async () => {
    refreshMock.mockRejectedValue(unauthorized())
    const store = useAuthStore()

    await store.restoreSession()

    expect(store.status).toBe('anonymous')
    expect(store.user).toBeNull()
    expect(store.errorMessage).toBe('')
  })

  it('服务不可达时进入错误态并保留提示文案', async () => {
    refreshMock.mockRejectedValue(
      new ApiRequestError({ message: '无法连接后端服务', code: 'NETWORK_ERROR' }),
    )
    const store = useAuthStore()

    await store.restoreSession()

    expect(store.status).toBe('error')
    expect(store.errorMessage).toBe('无法连接后端服务')
  })

  it('登录成功后写入用户信息', async () => {
    loginMock.mockResolvedValueOnce(session)
    const store = useAuthStore()

    await store.signIn({ email: 'modeler@example.test', password: 'correct-password' })

    expect(store.status).toBe('authenticated')
    expect(store.user).toEqual(session.user)
    expect(store.errorMessage).toBe('')
  })

  it('登录失败时保留未登录态并给出错误提示', async () => {
    loginMock.mockRejectedValueOnce(
      new ApiRequestError({ message: '邮箱或密码错误', code: 401, status: 401 }),
    )
    const store = useAuthStore()
    store.status = 'anonymous'

    await store.signIn({ email: 'modeler@example.test', password: 'wrong-password-123' })

    expect(store.status).toBe('anonymous')
    expect(store.user).toBeNull()
    expect(store.errorMessage).toBe('邮箱或密码错误')
  })

  it('注册走与登录相同的会话写入路径', async () => {
    registerMock.mockResolvedValue(session)
    const store = useAuthStore()

    await store.signUp({ email: 'new@example.test', password: 'correct-password' })

    expect(store.status).toBe('authenticated')
    expect(store.user).toEqual(session.user)
  })

  it('登出成功后清空登录态', async () => {
    refreshMock.mockResolvedValue(session)
    logoutMock.mockResolvedValue(undefined)
    const store = useAuthStore()
    await store.restoreSession()

    await store.signOut()

    expect(store.status).toBe('anonymous')
    expect(store.user).toBeNull()
  })

  it('登出时刷新凭证已失效也清空本地登录态', async () => {
    refreshMock.mockResolvedValue(session)
    logoutMock.mockRejectedValue(unauthorized())
    const store = useAuthStore()
    await store.restoreSession()

    await store.signOut()

    expect(store.status).toBe('anonymous')
    expect(store.errorMessage).toBe(MESSAGE_SESSION_EXPIRED)
  })
})
