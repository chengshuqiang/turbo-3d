import type { CreateProjectDto, UpdateProjectDto } from '../dto/project-dto.js'
import { ApiError } from '../common/api-error.js'
import type { ProjectRepository } from '../repositories/project-repository.js'
import type { ProjectListQuery, ProjectListResult } from '../types/index.js'
import type { Project } from '@3d-studio/shared'

/** 项目用例与业务错误语义；持久化细节留给 Repository。 */
export class ProjectService {
  private readonly repository: ProjectRepository

  constructor(repository: ProjectRepository) {
    this.repository = repository
  }

  list(query: ProjectListQuery): ProjectListResult {
    return this.repository.list(query)
  }

  create(input: CreateProjectDto): Project {
    return this.repository.create(input)
  }

  findById(id: string): Project {
    const project = this.repository.findById(id)
    if (!project) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return project
  }

  update(id: string, input: UpdateProjectDto): Project {
    const project = this.repository.update(id, input)
    if (!project) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return project
  }

  remove(id: string): void {
    if (!this.repository.remove(id)) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
  }
}
