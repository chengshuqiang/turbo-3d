import { Router } from 'express'
import type { DatabaseSync } from 'node:sqlite'
import type { HealthResponse } from '@3d-studio/shared'
import { SERVICE_VERSION } from '../common/constant.js'
import { isDatabaseHealthy } from '../db/database.js'

const HTTP_STATUS_SERVICE_UNAVAILABLE = 503

/** `GET /api/v1/health`：进程存活 + 数据库可读即视为健康。 */
export function createHealthRouter(db: DatabaseSync): Router {
  const router = Router()

  router.get('/', (_req, res) => {
    const databaseOk = isDatabaseHealthy(db)
    const body: HealthResponse = {
      status: databaseOk ? 'ok' : 'degraded',
      version: SERVICE_VERSION,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database: databaseOk ? 'ok' : 'error',
    }
    res.status(databaseOk ? 200 : HTTP_STATUS_SERVICE_UNAVAILABLE).json(body)
  })

  return router
}
