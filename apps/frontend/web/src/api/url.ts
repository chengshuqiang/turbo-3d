import { API_PREFIX } from '@3d-studio/shared'

/**
 * 归一化服务地址。
 *
 * 约定：`VITE_*` 只填服务地址（如 http://localhost:4000），版本前缀由 `API_PREFIX` 统一拼接。
 * 若配置里已经包含了 `/api/v1`，这里做一次容错剥离，避免出现双重前缀。
 */
export function normalizeBaseUrl(rawValue: string | undefined, fallback: string): string {
  const value = (rawValue ?? fallback).trim()
  const withoutTrailingSlash = value.replace(/\/+$/, '')
  return withoutTrailingSlash.endsWith(API_PREFIX)
    ? withoutTrailingSlash.slice(0, -API_PREFIX.length)
    : withoutTrailingSlash
}
