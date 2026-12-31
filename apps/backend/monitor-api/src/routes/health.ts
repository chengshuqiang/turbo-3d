import type { RequestHandler } from 'express'
import { API_SUCCESS_MESSAGE } from '@3d-studio/shared'
import type { MonitorStorage } from '@/storage'

/** 健康检查：数据目录与日志目录可写即可用。 */
export function healthHandler(storage: MonitorStorage): RequestHandler {
  return async (_request, response, next) => {
    try {
      const healthy = await storage.isHealthy()
      const status = healthy ? 200 : 503
      response.status(status).json({
        data: {
          status: healthy ? 'ok' : 'degraded',
          timestamp: new Date().toISOString(),
        },
        msg: healthy ? API_SUCCESS_MESSAGE : 'Storage unavailable',
        code: status,
      })
    } catch (error) {
      next(error)
    }
  }
}
