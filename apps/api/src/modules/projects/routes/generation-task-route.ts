import { Router } from 'express'
import type { GenerationTaskController } from '../controllers/generation-task-controller.js'

export function createGenerationTaskRouter(controller: GenerationTaskController): Router {
  const router = Router({ mergeParams: true })
  router.post('/', controller.create)
  router.get('/:taskId', controller.find)
  return router
}
