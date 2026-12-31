import type { RequestHandler } from 'express'
import { AUTH_CLIENT_HEADER_NAME, AUTH_CLIENT_HEADER_VALUE } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'

/**
 * 刷新与登出的 CSRF 防护：
 * - 必须携带自定义请求头（跨站表单无法伪造非简单请求头）；
 * - 浏览器请求必须来自白名单 Origin。
 */
export function createOriginGuard(allowedOrigins: readonly string[]): RequestHandler {
  const allowed = new Set(allowedOrigins)

  return (req, _res, next) => {
    if (req.get(AUTH_CLIENT_HEADER_NAME) !== AUTH_CLIENT_HEADER_VALUE) {
      next(ApiError.forbidden('缺少客户端校验请求头'))
      return
    }
    const origin = req.get('origin')
    if (origin && !allowed.has(origin)) {
      next(ApiError.forbidden())
      return
    }
    next()
  }
}
