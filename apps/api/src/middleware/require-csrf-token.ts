import { timingSafeEqual } from 'node:crypto'
import type { RequestHandler } from 'express'
import { AUTH_CSRF_HEADER_NAME } from '@3d-studio/shared'
import { ApiError } from '../common/api-error.js'

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS'])

/** 非安全 HTTP 方法必须提交与会话绑定的随机 token。 */
export const requireCsrfToken: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    next()
    return
  }

  const expected = req.session.csrfToken
  const provided = req.get(AUTH_CSRF_HEADER_NAME)
  if (!expected || !provided) {
    next(ApiError.csrfInvalid())
    return
  }

  const expectedBytes = Buffer.from(expected)
  const providedBytes = Buffer.from(provided)
  if (
    expectedBytes.length !== providedBytes.length ||
    !timingSafeEqual(expectedBytes, providedBytes)
  ) {
    next(ApiError.csrfInvalid())
    return
  }

  next()
}
