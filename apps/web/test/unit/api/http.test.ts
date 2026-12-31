import { afterEach, describe, expect, it } from 'vitest'
import { AxiosHeaders } from 'axios'
import type { AxiosAdapter } from 'axios'
import { API_PREFIX, AUTH_CSRF_HEADER_NAME } from '@3d-studio/shared'
import { httpClient, normalizeBaseUrl, setCsrfToken } from '@/api/http'

describe('normalizeBaseUrl', () => {
  it('保留不含前缀的服务地址', () => {
    expect(normalizeBaseUrl('http://localhost:4000')).toBe('http://localhost:4000')
  })

  describe('authenticated HTTP client', () => {
    const originalAdapter = httpClient.defaults.adapter

    afterEach(() => {
      httpClient.defaults.adapter = originalAdapter
      setCsrfToken(null)
    })

    it('sends cookies and attaches the in-memory CSRF token to writes', async () => {
      const adapter: AxiosAdapter = async (config) => ({
        config,
        data: {},
        headers: new AxiosHeaders(),
        status: 200,
        statusText: 'OK',
      })
      httpClient.defaults.adapter = adapter
      setCsrfToken('csrf-in-memory')

      const response = await httpClient.post('/test', {})

      expect(httpClient.defaults.withCredentials).toBe(true)
      expect(response.config.headers.get(AUTH_CSRF_HEADER_NAME)).toBe('csrf-in-memory')
    })

    it('解包统一响应外壳，调用方直接拿到业务数据', async () => {
      const adapter: AxiosAdapter = async (config) => ({
        config,
        data: { data: { ok: true }, msg: '操作成功', code: 200 },
        headers: new AxiosHeaders(),
        status: 200,
        statusText: 'OK',
      })
      httpClient.defaults.adapter = adapter

      const response = await httpClient.get('/test')

      expect(response.data).toEqual({ ok: true })
    })

    it('does not attach a CSRF header to safe reads', async () => {
      const adapter: AxiosAdapter = async (config) => ({
        config,
        data: {},
        headers: new AxiosHeaders(),
        status: 200,
        statusText: 'OK',
      })
      httpClient.defaults.adapter = adapter
      setCsrfToken('csrf-in-memory')

      const response = await httpClient.get('/test')

      expect(response.config.headers.get(AUTH_CSRF_HEADER_NAME)).toBeUndefined()
    })
  })

  it('去掉尾部斜杠', () => {
    expect(normalizeBaseUrl('http://localhost:4000/')).toBe('http://localhost:4000')
  })

  it('剥离重复的版本前缀，避免出现 /api/v1/api/v1', () => {
    expect(normalizeBaseUrl(`http://localhost:4000${API_PREFIX}`)).toBe('http://localhost:4000')
    expect(normalizeBaseUrl(`http://localhost:4000${API_PREFIX}/`)).toBe('http://localhost:4000')
  })

  it('缺省时回落到本地服务地址', () => {
    expect(normalizeBaseUrl(undefined)).toBe('http://localhost:4000')
  })
})
