import type { RequestHandler } from 'express'
import { extractBearerToken } from '@3d-studio/auth-jwt'
import type { AccessTokenVerifier } from '@3d-studio/auth-jwt'
import { ApiError } from '@/common/api-error'
import { AUTH_ACCESS_TOKEN_HEADER_NAME, AUTH_ACCESS_TOKEN_PREFIX } from '@3d-studio/shared'

/** 401 时提示客户端使用 Bearer 认证（与 monitor-api 的查询鉴权保持一致）。 */
const WWW_AUTHENTICATE_VALUE = `${AUTH_ACCESS_TOKEN_PREFIX.trim()} realm="3d-studio"`

/**
 * 校验 Authorization 中的 Access JWT（签名、签发者、受众与有效期）。
 * 通过后把 `sub` 写入 `req.authenticatedUserId`，项目服务仍按此 ID 限定每次查询。
 */
export function createRequireAccessToken(verifier: AccessTokenVerifier): RequestHandler {
  return async (req, res, next) => {
    const token = extractBearerToken(req.get(AUTH_ACCESS_TOKEN_HEADER_NAME))
    if (!token) {
      res.setHeader('WWW-Authenticate', WWW_AUTHENTICATE_VALUE)
      next(ApiError.unauthorized())
      return
    }
    try {
      const claims = await verifier.verify(token)
      req.authenticatedUserId = claims.sub
      next()
    } catch {
      res.setHeader('WWW-Authenticate', WWW_AUTHENTICATE_VALUE)
      next(ApiError.unauthorized('登录状态已失效，请重新登录'))
    }
  }
}
