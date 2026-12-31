import type { Request, RequestHandler } from 'express'
import type { Logger } from 'pino'
import { DEFAULT_PAGE_SIZE, DEFAULT_PROJECT_LIST_SCOPE, toPageMeta } from '@3d-studio/shared'
import type { ProjectListResponse } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'
import { successBody } from '@/common/api-response'
import { HTTP_STATUS_CREATED, HTTP_STATUS_OK } from '@/common/constant'
import {
  createProjectSchema,
  listProjectsQuerySchema,
  updateProjectSchema,
} from '@/modules/projects/dto/project-dto'
import { parseOrThrow } from '@/common/validation'
import type { ProjectService } from '@/modules/projects/services/project-service'
import type { ProjectControllerDeps } from '@/modules/projects/types'

function getProjectId(req: Request): string {
  const { id } = req.params
  if (typeof id !== 'string') {
    throw ApiError.validation('项目 ID 不合法')
  }
  return id
}

function getUserId(req: Request): string {
  const { authenticatedUserId } = req
  if (typeof authenticatedUserId !== 'string') {
    throw ApiError.unauthorized()
  }
  return authenticatedUserId
}

/** 负责 HTTP DTO 校验、状态码与响应映射，不直接访问持久层。 */
export class ProjectController {
  private readonly service: ProjectService
  private readonly logger: Logger

  constructor({ service, logger }: ProjectControllerDeps) {
    this.service = service
    this.logger = logger
  }

  readonly list: RequestHandler = (req, res) => {
    const query = parseOrThrow(listProjectsQuerySchema, req.query, '分页参数不合法')
    const limit = query.limit ?? DEFAULT_PAGE_SIZE
    const offset = query.offset ?? 0
    const { items, total } = this.service.list(getUserId(req), {
      limit,
      offset,
      scope: query.scope ?? DEFAULT_PROJECT_LIST_SCOPE,
    })
    const body: ProjectListResponse = successBody({
      list: items,
      page: toPageMeta(total, offset, limit),
    })
    res.status(HTTP_STATUS_OK).json(body)
  }

  readonly create: RequestHandler = (req, res) => {
    const payload = parseOrThrow(createProjectSchema, req.body, '项目数据不合法')
    const project = this.service.create(getUserId(req), payload)
    this.logger.info(
      { requestId: String(req.id), projectId: project.id, objectCount: project.objectCount },
      'project.created',
    )
    res.status(HTTP_STATUS_CREATED).json(successBody(project))
  }

  /** 读取单个项目：自己的项目或他人公开的项目；写入类端点仍只允许所有者。 */
  readonly findById: RequestHandler = (req, res) => {
    res
      .status(HTTP_STATUS_OK)
      .json(successBody(this.service.findViewableById(getProjectId(req), getUserId(req))))
  }

  readonly update: RequestHandler = (req, res) => {
    const payload = parseOrThrow(updateProjectSchema, req.body, '项目数据不合法')
    const project = this.service.update(getProjectId(req), getUserId(req), payload)
    this.logger.info(
      { requestId: String(req.id), projectId: project.id, objectCount: project.objectCount },
      'project.updated',
    )
    res.status(HTTP_STATUS_OK).json(successBody(project))
  }

  readonly duplicate: RequestHandler = (req, res) => {
    const sourceProjectId = getProjectId(req)
    const project = this.service.duplicate(sourceProjectId, getUserId(req))
    this.logger.info(
      {
        requestId: String(req.id),
        sourceProjectId,
        projectId: project.id,
        objectCount: project.objectCount,
      },
      'project.duplicated',
    )
    res.status(HTTP_STATUS_CREATED).json(successBody(project))
  }

  readonly remove: RequestHandler = (req, res) => {
    const id = getProjectId(req)
    this.service.remove(id, getUserId(req))
    this.logger.info({ requestId: String(req.id), projectId: id }, 'project.deleted')
    res.status(HTTP_STATUS_OK).json(successBody(null))
  }
}
