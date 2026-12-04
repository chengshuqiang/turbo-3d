import rateLimit from 'express-rate-limit'
import { ApiError } from '../../../common/api-error.js'
import {
  AUTH_RATE_LIMIT_MAX_REQUESTS,
  AUTH_RATE_LIMIT_WINDOW_MS,
} from '../../../common/constant.js'

/** 注册和登录共用的 IP 限流器；每个应用实例拥有独立计数器。 */
export function createAuthRateLimiter() {
  return rateLimit({
    windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
    limit: AUTH_RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => next(ApiError.rateLimited()),
  })
}
