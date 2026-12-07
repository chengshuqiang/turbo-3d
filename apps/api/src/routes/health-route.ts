import { Router } from 'express'
import type { HealthResponse } from '@3d-studio/shared'
import { SERVICE_VERSION } from '../common/constant.js'

const HTTP_STATUS_SERVICE_UNAVAILABLE = 503

/** `GET /api/v1/health`：进程存活 + 本地 JSON 文件可读即视为健康。 */
export function createHealthRouter(storageHealth: () => boolean): Router {
  const router = Router()

  router.get('/', (_req, res) => {
    const storageOk = storageHealth()
    const body: HealthResponse = {
      status: storageOk ? 'ok' : 'degraded',
      version: SERVICE_VERSION,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      storage: storageOk ? 'ok' : 'error',
    }
    res.status(storageOk ? 200 : HTTP_STATUS_SERVICE_UNAVAILABLE).json(body)
  })

  return router
}
