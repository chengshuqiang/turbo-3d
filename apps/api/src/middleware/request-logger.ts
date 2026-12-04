import type { RequestHandler } from 'express'
import type { Logger } from 'pino'
import { API_PREFIX } from '@3d-studio/shared'
import {
  HEALTH_ROUTE,
  HTTP_STATUS_CLIENT_ERROR,
  HTTP_STATUS_SERVER_ERROR,
} from '../common/constant.js'

const NANOSECONDS_PER_MILLISECOND = 1_000_000
const HEALTH_PATH = `${API_PREFIX}${HEALTH_ROUTE}`

/**
 * 结构化请求日志。
 *
 * 只记录方法、路径、状态码、耗时与请求 ID；
 * **不记录**请求体、查询串内容、Cookie 与 Authorization，避免敏感数据落盘。
 * 健康检查调用频率高，降级为 debug 级别以免污染访问日志。
 */
export function createRequestLogger(logger: Logger): RequestHandler {
  return (req, res, next) => {
    const startedAt = process.hrtime.bigint()

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startedAt) / NANOSECONDS_PER_MILLISECOND
      const payload = {
        requestId: req.id,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        status: res.statusCode,
        durationMs: Math.round(durationMs),
      }

      if (req.originalUrl.startsWith(HEALTH_PATH)) {
        logger.debug(payload, 'request.completed')
        return
      }
      if (res.statusCode >= HTTP_STATUS_SERVER_ERROR) {
        logger.error(payload, 'request.completed')
        return
      }
      if (res.statusCode >= HTTP_STATUS_CLIENT_ERROR) {
        logger.warn(payload, 'request.completed')
        return
      }
      logger.info(payload, 'request.completed')
    })

    next()
  }
}
