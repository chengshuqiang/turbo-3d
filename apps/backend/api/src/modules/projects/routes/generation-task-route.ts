import { Router } from 'express'
import type { GenerationTaskController } from '@/modules/projects/controllers/generation-task-controller'

export function createGenerationTaskRouter(controller: GenerationTaskController): Router {
  const router = Router({ mergeParams: true })
  router.post('/', controller.create)
  router.get('/:taskId', controller.find)
  return router
}
