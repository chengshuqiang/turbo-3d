import type { RequestHandler } from 'express'
import { extractBearerToken } from '@3d-studio/auth-jwt'
import type { AccessTokenVerifier } from '@3d-studio/auth-jwt'
import { ApiError } from '@/common/api-error'

/** 校验 Authorization 中的 Access Token，并把用户 ID 写入请求上下文。 */
export function createRequireAccessToken(verifier: AccessTokenVerifier): RequestHandler {
  return async (req, _res, next) => {
    const token = extractBearerToken(req.get('authorization'))
    if (!token) {
      next(ApiError.unauthorized())
      return
    }
    try {
      const claims = await verifier.verify(token)
      req.authenticatedUserId = claims.sub
      next()
    } catch {
      next(ApiError.unauthorized('登录状态已失效，请重新登录'))
    }
  }
}
