import rateLimit from 'express-rate-limit'
import { ApiError } from '@/common/api-error'

/** 登录 / 注册共用的 IP 限流器工厂；每个应用实例拥有独立计数器。 */
export function createAuthRateLimiter(options: { windowMs: number; max: number }) {
  return rateLimit({
    windowMs: options.windowMs,
    limit: options.max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => next(ApiError.rateLimited()),
  })
}
