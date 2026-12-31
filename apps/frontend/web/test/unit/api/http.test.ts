import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import { API_PREFIX, AUTH_ACCESS_TOKEN_HEADER_NAME } from '@3d-studio/shared'
import type { AuthTokenResponse } from '@3d-studio/shared'
import {
  httpClient,
  refreshAccessToken,
  setAccessToken,
  setSessionListener,
  setUnauthorizedListener,
} from '@/api/http'
import { normalizeBaseUrl } from '@/api/url'
import { ApiRequestError } from '@/api/errors'
import { requestRefresh } from '@/api/auth-api'

vi.mock('@/api/auth-api', () => ({ requestRefresh: vi.fn() }))

const refreshMock = vi.mocked(requestRefresh)

const session: AuthTokenResponse = {
  user: { id: 'user-1', email: 'modeler@example.test', createdAt: '2026-01-01T00:00:00.000Z' },
  accessToken: 'Bearer refreshed-token',
  expiresIn: 1800,
}

function okResponse(config: InternalAxiosRequestConfig, data: unknown): AxiosResponse {
  return { config, data, headers: new AxiosHeaders(), status: 200, statusText: 'OK' }
}

function unauthorizedError(config: InternalAxiosRequestConfig): AxiosError {
  return new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
    config,
    data: { data: null, msg: '请先登录', code: 401 },
    headers: new AxiosHeaders(),
    status: 401,
    statusText: 'Unauthorized',
  })
}

describe('normalizeBaseUrl', () => {
  const fallback = 'http://localhost:4000'

  it('保留不含前缀的服务地址', () => {
    expect(normalizeBaseUrl('http://localhost:4000', fallback)).toBe(fallback)
  })

  it('去掉尾部斜杠', () => {
    expect(normalizeBaseUrl('http://localhost:4000/', fallback)).toBe(fallback)
  })

  it('剥离重复的版本前缀，避免出现 /api/v1/api/v1', () => {
    expect(normalizeBaseUrl(`${fallback}${API_PREFIX}`, fallback)).toBe(fallback)
    expect(normalizeBaseUrl(`${fallback}${API_PREFIX}/`, fallback)).toBe(fallback)
  })

  it('缺省时回落到本地服务地址', () => {
    expect(normalizeBaseUrl(undefined, fallback)).toBe(fallback)
  })

  it('认证服务地址同样剥离版本前缀', () => {
    expect(normalizeBaseUrl('http://localhost:4020/api/v1', 'http://localhost:4020')).toBe(
      'http://localhost:4020',
    )
  })
})

describe('authenticated HTTP client', () => {
  const originalAdapter = httpClient.defaults.adapter

  beforeEach(() => {
    refreshMock.mockReset()
  })

  afterEach(() => {
    httpClient.defaults.adapter = originalAdapter
    setAccessToken(null)
    setSessionListener(null)
    setUnauthorizedListener(null)
  })

  it('attaches the in-memory access token to requests', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      ...okResponse(config, {}),
      data: { data: {}, msg: '操作成功', code: 200 },
    })
    httpClient.defaults.adapter = adapter
    setAccessToken('Bearer access-token')

    const response = await httpClient.get('/test')

    expect(response.config.headers.get(AUTH_ACCESS_TOKEN_HEADER_NAME)).toBe('Bearer access-token')
  })

  it('sends no Authorization header before login', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      ...okResponse(config, {}),
      data: { data: {}, msg: '操作成功', code: 200 },
    })
    httpClient.defaults.adapter = adapter

    const response = await httpClient.get('/test')

    expect(response.config.headers.get(AUTH_ACCESS_TOKEN_HEADER_NAME)).toBeUndefined()
  })

  it('解包统一响应外壳，调用方直接拿到业务数据', async () => {
    const adapter: AxiosAdapter = async (config) => ({
      ...okResponse(config, { data: { ok: true }, msg: '操作成功', code: 200 }),
    })
    httpClient.defaults.adapter = adapter

    const response = await httpClient.get('/test')

    expect(response.data).toEqual({ ok: true })
  })

  it('401 时单飞刷新并重放一次原请求', async () => {
    let refreshes = 0
    refreshMock.mockImplementation(async () => {
      refreshes += 1
      return session
    })
    const adapter: AxiosAdapter = async (config) => {
      if (config.headers.get(AUTH_ACCESS_TOKEN_HEADER_NAME) !== session.accessToken) {
        throw unauthorizedError(config)
      }
      return { ...okResponse(config, {}), data: { data: { ok: true }, msg: '操作成功', code: 200 } }
    }
    httpClient.defaults.adapter = adapter

    const [first, second] = await Promise.all([
      httpClient.get<{ ok: boolean }>('/first'),
      httpClient.get<{ ok: boolean }>('/second'),
    ])

    expect(first.data).toEqual({ ok: true })
    expect(second.data).toEqual({ ok: true })
    expect(refreshes).toBe(1)
  })

  it('刷新失败且令牌失效时回调未授权监听并抛出归一化错误', async () => {
    refreshMock.mockRejectedValue(
      new ApiRequestError({ message: '请先登录', code: 401, status: 401 }),
    )
    const onUnauthorized = vi.fn()
    setUnauthorizedListener(onUnauthorized)
    const adapter: AxiosAdapter = async (config) => {
      throw unauthorizedError(config)
    }
    httpClient.defaults.adapter = adapter

    await expect(httpClient.get('/test')).rejects.toMatchObject({ status: 401 })
    expect(onUnauthorized).toHaveBeenCalledTimes(1)
  })

  it('刷新成功后将新会话通知订阅者', async () => {
    refreshMock.mockResolvedValue(session)
    const onSession = vi.fn()
    setSessionListener(onSession)

    await refreshAccessToken()

    expect(onSession).toHaveBeenCalledWith(session)
  })
})
