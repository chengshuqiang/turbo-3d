import type { RequestHandler } from 'express'
import type { MonitorStorage } from '../storage.js'

/** 健康检查：数据目录与日志目录可写即可用。 */
export function healthHandler(storage: MonitorStorage): RequestHandler {
  return async (_request, response, next) => {
    try {
      const healthy = await storage.isHealthy()
      response.status(healthy ? 200 : 503).json({
        status: healthy ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
      })
    } catch (error) {
      next(error)
    }
  }
}
