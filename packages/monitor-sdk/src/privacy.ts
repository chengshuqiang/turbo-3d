import type { MonitorEvent } from './types.js'
import {
  BEARER,
  DYNAMIC_PATH_ID,
  EMAIL,
  LONG_IDENTIFIER,
  MAX_CUSTOM_NAME_LENGTH,
  MAX_CUSTOM_KEY_LENGTH,
  MAX_CUSTOM_PROPERTIES,
  MAX_PATH_SEGMENT_LENGTH,
  MAX_ROUTE_NAME_LENGTH,
  MAX_TEXT_LENGTH,
  QUERY_OR_HASH,
  SECRET_ASSIGNMENT,
  SECRET_KEY,
  URL_WITH_QUERY,
  UUID,
} from './constant.js'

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

export function sanitizePage(input: MonitorEvent['page']): MonitorEvent['page'] | undefined {
  if (!input) return undefined
  const page: NonNullable<MonitorEvent['page']> = {}
  const title = sanitizeText(input.title)
  const path = sanitizePath(input.path)
  const routeName = sanitizeText(input.routeName, MAX_ROUTE_NAME_LENGTH)
  if (title) page.title = title
  if (path) page.path = path
  if (routeName) page.routeName = routeName

  if (typeof input.referrerOrigin === 'string') {
    try {
      const origin = new URL(input.referrerOrigin).origin
      if (origin !== 'null') page.referrerOrigin = origin.slice(0, 256)
    } catch {
      // Invalid referrers are omitted.
    }
  }
  return Object.keys(page).length ? page : undefined
}

export function sanitizeCustom(input: MonitorEvent['custom']): MonitorEvent['custom'] | undefined {
  if (!input || typeof input.name !== 'string') return undefined
  const name = sanitizeText(input.name, MAX_CUSTOM_NAME_LENGTH)
  if (!name) return undefined
  const properties: NonNullable<MonitorEvent['custom']>['properties'] = {}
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
