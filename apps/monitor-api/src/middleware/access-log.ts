import type { RequestHandler } from 'express'
import { API_PREFIX } from '../constants.js'
import type { LogRecorder, RequestIdStore } from '../types/http.js'

export interface AccessLogOptions {
  requestIds: RequestIdStore
  record: LogRecorder
}

/**
 * 访问日志：只记录请求方法、路由模板、状态码与耗时。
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
      const fields = {
        requestId: options.requestIds.get(request),
        method: request.method,
        route: path,
        statusCode,
        durationMs: Math.round(durationMs),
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
