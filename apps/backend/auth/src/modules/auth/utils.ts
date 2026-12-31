import type { CookieOptions, Response } from 'express'
import type { CookieConfig } from '@/types/index'

/** 解析 Cookie 头中的指定名称；同名多个时取第一个。 */
export function readCookie(header: string | undefined, name: string): string | null {
  if (!header) {
    return null
  }
  for (const part of header.split(';')) {
    const separatorIndex = part.indexOf('=')
    if (separatorIndex < 0) {
      continue
    }
    if (part.slice(0, separatorIndex).trim() === name) {
      return decodeURIComponent(part.slice(separatorIndex + 1).trim())
    }
  }
  return null
}

/** Refresh Cookie 属性：HttpOnly + SameSite=Lax，仅发送到认证接口。 */
export function refreshCookieOptions(config: CookieConfig): CookieOptions {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: config.secure,
    path: config.path,
    domain: config.domain,
    maxAge: config.maxAgeMs,
  }
}

export function setRefreshCookie(res: Response, config: CookieConfig, token: string): void {
  res.cookie(config.name, token, refreshCookieOptions(config))
}

export function clearRefreshCookie(res: Response, config: CookieConfig): void {
  const { maxAge: _maxAge, ...options } = refreshCookieOptions(config)
  res.clearCookie(config.name, options)
}
