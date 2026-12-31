import type { MonitorCustom, MonitorEvent, MonitorPage } from '../types/event.ts'
import type { PageSessionView } from '../types/session.ts'
import {
  BEARER,
  DYNAMIC_PATH_ID,
  EMAIL,
  LONG_IDENTIFIER,
  MAX_CUSTOM_KEY_LENGTH,
  MAX_CUSTOM_NAME_LENGTH,
  MAX_CUSTOM_PROPERTIES,
  MAX_PAGE_NAME_LENGTH,
  MAX_PATH_SEGMENT_LENGTH,
  MAX_ROUTE_NAME_LENGTH,
  MAX_STACK_LENGTH,
  MAX_TEXT_LENGTH,
  MAX_URL_LENGTH,
  QUERY_OR_HASH,
  SECRET_ASSIGNMENT,
  SECRET_KEY,
  URL_WITH_QUERY,
  UUID,
} from '../constants.ts'

/** 去掉查询串、hash、凭证、邮箱、长 ID 等敏感片段。 */
export function sanitizeText(value: unknown, maxLength = MAX_TEXT_LENGTH): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(URL_WITH_QUERY, '$1')
    .replace(QUERY_OR_HASH, '$1')
    .replace(BEARER, '[redacted]')
    .replace(SECRET_ASSIGNMENT, '$1=[redacted]')
    .replace(EMAIL, '[redacted]')
    .replace(UUID, '[redacted]')
    .replace(LONG_IDENTIFIER, '[redacted]')
    .slice(0, maxLength)
}

/**
 * 链路标识（sessionId / traceId）：SDK 自己生成的随机关联 ID，
 * 只做字符白名单与长度截断；不能走 `sanitizeText`，否则 UUID 会被当作敏感信息脱敏。
 */
export function sanitizeLinkId(value: unknown, maxLength: number): string | undefined {
  if (typeof value !== 'string') return undefined
  const cleaned = value.trim().replace(/[^A-Za-z0-9_-]/g, '')
  return cleaned ? cleaned.slice(0, maxLength) : undefined
}

/**
 * 完整 URL：保留查询串与 hash 便于定位问题，只把已知敏感值替换为 `[redacted]`。
 * 与 `sanitizeText` 的差别是不砍掉 query / hash。
 */
export function sanitizeUrl(value: unknown, maxLength = MAX_URL_LENGTH): string | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined
  const sanitized = value
    .replace(BEARER, '[redacted]')
    .replace(SECRET_ASSIGNMENT, '$1=[redacted]')
    .replace(EMAIL, '[redacted]')
    .replace(UUID, '[redacted]')
    .replace(LONG_IDENTIFIER, '[redacted]')
    .slice(0, maxLength)
  return sanitized || undefined
}

/**
 * 错误堆栈：保留结构与位置信息供大屏高亮，只替换凭证、邮箱与 UUID。
 * 不抹除长标识符，避免把文件名与函数名一起改掉。
 */
export function sanitizeStack(value: unknown, maxLength = MAX_STACK_LENGTH): string | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined
  const sanitized = value
    .replace(BEARER, '[redacted]')
    .replace(SECRET_ASSIGNMENT, '$1=[redacted]')
    .replace(EMAIL, '[redacted]')
    .replace(UUID, '[redacted]')
    .slice(0, maxLength)
  return sanitized || undefined
}

export function sanitizePath(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.length === 0) return undefined
  let pathname: string
  try {
    pathname = new URL(value, 'https://monitor.invalid').pathname
  } catch {
    pathname = value.split(/[?#]/, 1)[0] ?? ''
  }
  const segments = pathname.split('/').filter(Boolean)
  let redactNext = false
  const safeSegments = segments.map((segment) => {
    if (redactNext) {
      redactNext = false
      return '[id]'
    }
    if (
      /^(users?|sessions?|accounts?|profiles?|members?|projects?|organizations?|teams?|workspaces?)$/i.test(
        segment,
      )
    ) {
      redactNext = true
      return segment.toLowerCase()
    }
    if (UUID.test(segment) || /^\d+$/.test(segment) || DYNAMIC_PATH_ID.test(segment)) {
      UUID.lastIndex = 0
      return '[id]'
    }
    UUID.lastIndex = 0
    return sanitizeText(segment, MAX_PATH_SEGMENT_LENGTH).replace(/[/?#]/g, '')
  })
  return `/${safeSegments.join('/')}`.slice(0, MAX_TEXT_LENGTH)
}

/**
 * 清洗页面信息。
 * 页面会话时间字段只能由会话层提供（`session` 参数），外部传入的会被忽略。
 */
export function sanitizePage(
  input: MonitorEvent['page'],
  session?: PageSessionView,
): MonitorEvent['page'] | undefined {
  const page: MonitorPage = {}
  if (input) {
    const title = sanitizeText(input.title)
    const url = sanitizeUrl(input.url)
    const path = sanitizePath(input.path)
    const routeName = sanitizeText(input.routeName, MAX_ROUTE_NAME_LENGTH)
    const name = sanitizeText(input.name, MAX_PAGE_NAME_LENGTH)
    if (title) page.title = title
    if (url) page.url = url
    if (path) page.path = path
    if (routeName) page.routeName = routeName
    if (name) page.name = name

    if (typeof input.referrerOrigin === 'string') {
      try {
        const origin = new URL(input.referrerOrigin).origin
        if (origin !== 'null') page.referrerOrigin = origin.slice(0, 256)
      } catch {
        // 非法 referrer 直接丢弃。
      }
    }
  }

  if (session) {
    const name = sanitizeText(session.name, MAX_PAGE_NAME_LENGTH) || page.name
    if (name) page.name = name
    page.enteredAt = session.enteredAt
    page.refreshCount = session.refreshCount
    if (session.leftAt) page.leftAt = session.leftAt
    if (session.refreshAt) page.refreshAt = session.refreshAt
  }
  return Object.keys(page).length ? page : undefined
}

export function sanitizeCustom(input: MonitorEvent['custom']): MonitorEvent['custom'] | undefined {
  if (!input || typeof input.name !== 'string') return undefined
  const name = sanitizeText(input.name, MAX_CUSTOM_NAME_LENGTH)
  if (!name) return undefined
  const properties: NonNullable<MonitorCustom['properties']> = {}
  let count = 0
  for (const [rawKey, rawValue] of Object.entries(input.properties ?? {})) {
    if (count >= MAX_CUSTOM_PROPERTIES) break
    const key = sanitizeText(rawKey, MAX_CUSTOM_KEY_LENGTH)
    if (!key || SECRET_KEY.test(key)) continue
    if (typeof rawValue === 'string') {
      properties[key] = sanitizeText(rawValue)
    } else if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
      properties[key] = rawValue
    } else if (typeof rawValue === 'boolean' || rawValue === null) {
      properties[key] = rawValue
    } else {
      continue
    }
    count += 1
  }
  return {
    name,
    ...(Object.keys(properties).length ? { properties } : {}),
  }
}
