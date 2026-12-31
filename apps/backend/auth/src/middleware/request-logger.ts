import type { RequestHandler } from 'express'
import type { Logger } from 'pino'
import { API_PREFIX } from '@3d-studio/shared'
import { HEALTH_ROUTE, HTTP_STATUS_CLIENT_ERROR, HTTP_STATUS_SERVER_ERROR } from '@/common/constant'

const NANOSECONDS_PER_MILLISECOND = 1_000_000

/**
 * 结构化请求日志：只记录方法、路径、状态码、耗时与请求 ID；
 * 不记录请求体、Cookie、Authorization 与邮箱密码。
 */
export function createRequestLogger(logger: Logger): RequestHandler {
  const accessLogger = logger.child({ logType: 'access' })
  const errorLogger = logger.child({ logType: 'error' })

  return (req, res, next) => {
    const startedAt = process.hrtime.bigint()

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / NANOSECONDS_PER_MILLISECOND
      const payload = {
        requestId: req.id,
        method: req.method,
        path: req.path,
        status: res.statusCode,
        durationMs: Math.round(durationMs),
      }

      if (
        req.originalUrl.startsWith(HEALTH_ROUTE) ||
        req.originalUrl.startsWith(`${API_PREFIX}${HEALTH_ROUTE}`)
      ) {
        accessLogger.debug(payload, 'request.completed')
        return
      }
      if (res.statusCode >= HTTP_STATUS_CLIENT_ERROR) {
        accessLogger.warn(payload, 'request.completed')
      } else {
        accessLogger.info(payload, 'request.completed')
      }
      if (res.statusCode >= HTTP_STATUS_SERVER_ERROR) {
        errorLogger.error(payload, 'request.completed')
      }
    })

    next()
  }
}
