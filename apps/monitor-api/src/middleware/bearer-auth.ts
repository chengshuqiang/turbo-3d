import type { RequestHandler } from 'express'
import type { RequestIdStore } from '../types/http.ts'
import { constantTimeEqual } from '../utils/auth.ts'
import { errorBody } from '../utils/http.ts'

/** 查询接口使用独立的 Bearer 令牌，与浏览器采集通道分离。 */
export function bearerAuth(token: string, requestIds: RequestIdStore): RequestHandler {
  return (request, response, next) => {
    const authorization = request.header('authorization')
    const bearerToken = authorization?.match(/^Bearer\s+(.+)$/i)?.[1]
    if (!constantTimeEqual(bearerToken, token)) {
      response
        .status(401)
        .setHeader('WWW-Authenticate', 'Bearer')
        .json(
          errorBody(
            requestIds.get(request),
            'QUERY_AUTH_REQUIRED',
            'Query bearer token required or invalid',
          ),
        )
      return
    }
    next()
  }
}
