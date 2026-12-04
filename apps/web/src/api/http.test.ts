import { describe, expect, it } from 'vitest'
import { API_PREFIX } from '@3d-studio/shared'
import { normalizeBaseUrl } from './http'

describe('normalizeBaseUrl', () => {
  it('保留不含前缀的服务地址', () => {
    expect(normalizeBaseUrl('http://localhost:4000')).toBe('http://localhost:4000')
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
