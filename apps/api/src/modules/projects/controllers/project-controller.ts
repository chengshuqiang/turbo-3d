import type { Request, RequestHandler } from 'express'
import type { Logger } from 'pino'
import { DEFAULT_PAGE_SIZE, type ProjectListResponse } from '@3d-studio/shared'
import { ApiError } from '../../../common/api-error.js'
import { HTTP_STATUS_CREATED, HTTP_STATUS_NO_CONTENT } from '../../../common/constant.js'
import {
  createProjectSchema,
  listProjectsQuerySchema,
  updateProjectSchema,
} from '../dto/project-dto.js'
import { parseOrThrow } from '../../../common/validation.js'
import type { ProjectService } from '../services/project-service.js'

const HTTP_STATUS_OK = 200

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

interface ProjectControllerDeps {
  service: ProjectService
  logger: Logger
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
    const { items, total } = this.service.list(getUserId(req), { limit, offset })
    const body: ProjectListResponse = { items, total, limit, offset }
    res.status(HTTP_STATUS_OK).json(body)
  }

  readonly create: RequestHandler = (req, res) => {
    const payload = parseOrThrow(createProjectSchema, req.body, '项目数据不合法')
    const project = this.service.create(getUserId(req), payload)
    this.logger.info(
      { requestId: String(req.id), projectId: project.id, objectCount: project.objectCount },
      'project.created',
    )
    res.status(HTTP_STATUS_CREATED).json(project)
  }

  readonly findById: RequestHandler = (req, res) => {
    res.status(HTTP_STATUS_OK).json(this.service.findById(getProjectId(req), getUserId(req)))
  }

  readonly update: RequestHandler = (req, res) => {
    const payload = parseOrThrow(updateProjectSchema, req.body, '项目数据不合法')
    const project = this.service.update(getProjectId(req), getUserId(req), payload)
    this.logger.info(
      { requestId: String(req.id), projectId: project.id, objectCount: project.objectCount },
      'project.updated',
    )
    res.status(HTTP_STATUS_OK).json(project)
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
    res.status(HTTP_STATUS_CREATED).json(project)
  }

  readonly remove: RequestHandler = (req, res) => {
    const id = getProjectId(req)
    this.service.remove(id, getUserId(req))
    this.logger.info({ requestId: String(req.id), projectId: id }, 'project.deleted')
    res.status(HTTP_STATUS_NO_CONTENT).end()
  }
}
