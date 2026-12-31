import type { Request, RequestHandler } from 'express'
import { ApiError } from '@/common/api-error'
import { successBody } from '@/common/api-response'
import { parseOrThrow } from '@/common/validation'
import { createGenerationTaskSchema } from '@/modules/projects/dto/generation-dto'
import type { GenerationTaskService } from '@/modules/projects/services/generation-task-service'

function getParam(req: Request, key: string): string {
  const value = req.params[key]
  if (typeof value !== 'string') {
    throw ApiError.notFound()
  }
  return value
}

function getUserId(req: Request): string {
  if (typeof req.authenticatedUserId !== 'string') {
    throw ApiError.unauthorized()
  }
  return req.authenticatedUserId
}

export class GenerationTaskController {
  private readonly service: GenerationTaskService

  constructor(service: GenerationTaskService) {
    this.service = service
  }

  readonly create: RequestHandler = (req, res) => {
    const input = parseOrThrow(createGenerationTaskSchema, req.body, '三视图生成任务参数不合法')
    res
      .status(201)
      .json(successBody(this.service.create(getParam(req, 'id'), getUserId(req), input)))
  }

  readonly find: RequestHandler = (req, res) => {
    res
      .status(200)
      .json(
        successBody(
          this.service.find(getParam(req, 'id'), getUserId(req), getParam(req, 'taskId')),
        ),
      )
  }
}
