import type { Request, RequestHandler } from 'express'
import { API_PREFIX, DEVICE_FINGERPRINT_PATTERN } from '@/constants'
import type { AccessLogOptions } from '@/types/http'

/**
 * 从批量上报中取设备指纹，只返回 16 位十六进制散列本身。
 * 访问日志不记录请求体，但需要留下指纹以便按设备排查环境差异。
 */
function eventFingerprint(request: Request): string | undefined {
  const body: unknown = request.body
  if (!body || typeof body !== 'object') return undefined
  const events = (body as { events?: unknown }).events
  if (!Array.isArray(events)) return undefined
  const first: unknown = events[0]
  if (!first || typeof first !== 'object') return undefined
  const device = (first as { device?: unknown }).device
  if (!device || typeof device !== 'object') return undefined
  const fingerprint = (device as { fingerprint?: unknown }).fingerprint
  return typeof fingerprint === 'string' && DEVICE_FINGERPRINT_PATTERN.test(fingerprint)
    ? fingerprint
    : undefined
}

/**
 * 访问日志：只记录请求方法、路由模板、状态码、耗时与设备指纹散列。
 * 不记录 URL 查询串、请求体、Cookie、Authorization 与用户标识。
 */
export function accessLog(options: AccessLogOptions): RequestHandler {
  return (request, response, next) => {
    const startedAt = process.hrtime.bigint()
    response.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / 1_000_000
      const statusCode = response.statusCode
      const route = request.route?.path
      const path = route
        ? `${request.baseUrl}${String(route)}`.replace(/\/+$/, '') || '/'
        : `${API_PREFIX}/unmatched`
      const fingerprint = eventFingerprint(request)
      const fields = {
        requestId: options.requestIds.get(request),
        method: request.method,
        route: path,
        statusCode,
        durationMs: Math.round(durationMs),
        ...(fingerprint ? { fingerprint } : {}),
      }
      options.record(
        'access',
        statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'info',
        fields,
      )
      if (statusCode >= 500) options.record('error', 'error', fields)
    })
    next()
  }
}
