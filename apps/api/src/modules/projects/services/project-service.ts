import type { CreateProjectDto, UpdateProjectDto } from '../dto/project-dto.js'
import { ApiError } from '../../../common/api-error.js'
import type { ProjectRepository } from '../repositories/project-repository.js'
import type { ProjectListQuery, ProjectListResult } from '../../../types/index.js'
import type { Project } from '@3d-studio/shared'

/** 项目用例与业务错误语义；持久化细节留给 Repository。 */
export class ProjectService {
  private readonly repository: ProjectRepository

  constructor(repository: ProjectRepository) {
    this.repository = repository
  }

  list(userId: string, query: ProjectListQuery): ProjectListResult {
    return this.repository.list(userId, query)
  }

  create(userId: string, input: CreateProjectDto): Project {
    return this.repository.create(userId, input)
  }

  findById(id: string, userId: string): Project {
    const project = this.repository.findById(id, userId)
    if (!project) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return project
  }

  update(id: string, userId: string, input: UpdateProjectDto): Project {
    const project = this.repository.update(id, userId, input)
    if (!project) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return project
  }

  remove(id: string, userId: string): void {
    if (!this.repository.remove(id, userId)) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
  }
}
