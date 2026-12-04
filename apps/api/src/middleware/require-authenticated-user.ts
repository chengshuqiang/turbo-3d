import type { RequestHandler } from 'express'
import { ApiError } from '../common/api-error.js'

/** 把已验证的会话身份注入请求；项目服务仍需按此 ID 限定每次查询。 */
export const requireAuthenticatedUser: RequestHandler = (req, _res, next) => {
  const { userId } = req.session
  if (!userId) {
    next(ApiError.unauthorized())
    return
  }
  req.authenticatedUserId = userId
  next()
}
