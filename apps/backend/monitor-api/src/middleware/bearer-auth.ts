import type { RequestHandler } from 'express'
import { extractBearerToken } from '@3d-studio/auth-jwt'
import type { QueryAuthOptions } from '@/types/http'
import type { RequestIdStore } from '@/types/http'
import { constantTimeEqual } from '@/utils/auth'
import { errorBody } from '@/utils/http'

/**
 * 查询接口鉴权：Access JWT 或静态查询令牌二选一。
 *
 * 静态令牌用于脚本与 CI；浏览器大屏使用认证服务签发的 Access Token。
 * 上报接口保持无凭证，仅保留限流与隐私字段校验。
 */
export function bearerAuth(auth: QueryAuthOptions, requestIds: RequestIdStore): RequestHandler {
  return async (request, response, next) => {
    const token = extractBearerToken(request.header('authorization'))
    if (token) {
      if (auth.staticToken && constantTimeEqual(token, auth.staticToken)) {
        next()
        return
      }
      if (auth.accessTokenVerifier) {
        try {
          await auth.accessTokenVerifier.verify(token)
          next()
          return
        } catch {
          // 继续走统一 401，避免把验签细节暴露给调用方
        }
      }
    }

    response
      .status(401)
      .setHeader('WWW-Authenticate', 'Bearer')
      .json(errorBody(requestIds.get(request), 'Query bearer token required or invalid', 401))
  }
}
