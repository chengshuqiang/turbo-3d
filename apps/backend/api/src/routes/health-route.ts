import { Router } from 'express'
import type { HealthResponse } from '@3d-studio/shared'
import { API_SUCCESS_MESSAGE } from '@3d-studio/shared'
import { SERVICE_VERSION } from '@/common/constant'

const HTTP_STATUS_OK = 200
const HTTP_STATUS_SERVICE_UNAVAILABLE = 503

/** `GET /api/v1/health`：进程存活 + 本地 JSON 文件可读即视为健康。 */
export function createHealthRouter(storageHealth: () => boolean): Router {
  const router = Router()

  router.get('/', (_req, res) => {
    const storageOk = storageHealth()
    const status = storageOk ? HTTP_STATUS_OK : HTTP_STATUS_SERVICE_UNAVAILABLE
    const data: HealthResponse = {
      status: storageOk ? 'ok' : 'degraded',
      version: SERVICE_VERSION,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      storage: storageOk ? 'ok' : 'error',
    }
    res.status(status).json({
      data,
      msg: storageOk ? API_SUCCESS_MESSAGE : '本地存储不可用',
      code: status,
    })
  })

  return router
}
