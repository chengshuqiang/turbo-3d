import { randomUUID } from 'node:crypto'
import type { CreateProjectDto, UpdateProjectDto } from '@/modules/projects/dto/project-dto'
import { ApiError } from '@/common/api-error'
import type { ProjectRepository } from '@/modules/projects/repositories/project-repository'
import type { ProjectListQuery, ProjectListResult } from '@/types/index'
import type { Project } from '@3d-studio/shared'
import { createCarSceneSeed, PROJECT_NAME_MAX_LENGTH } from '@3d-studio/shared'
import type { ProjectAssetRepository } from '@/modules/projects/repositories/project-asset-repository'

const DEFAULT_PROJECT_NAME = '我的汽车'
const DEFAULT_PROJECT_DESCRIPTION =
  '默认 3D 汽车项目：车身、车顶、车窗、车轮、车灯和保险杠均可选中编辑。'
const COPY_NAME_SUFFIX = ' 副本'

function createCopyName(name: string): string {
  const base = name.slice(0, PROJECT_NAME_MAX_LENGTH - COPY_NAME_SUFFIX.length).trimEnd()
  return `${base}${COPY_NAME_SUFFIX}`
}

/** 项目用例与业务错误语义；持久化细节留给 Repository。 */
export class ProjectService {
  private readonly repository: ProjectRepository
  private readonly assets: ProjectAssetRepository
  private readonly defaultProjectPending = new Set<string>()

  constructor(repository: ProjectRepository, assets: ProjectAssetRepository) {
    this.repository = repository
    this.assets = assets
  }

  list(userId: string, query: ProjectListQuery): ProjectListResult {
    const result = this.repository.list(userId, query)
    if (result.total > 0 || query.offset > 0 || this.defaultProjectPending.has(userId)) {
      return result
    }
    this.defaultProjectPending.add(userId)
    try {
      this.createDefaultProject(userId)
    } finally {
      this.defaultProjectPending.delete(userId)
    }
    return this.repository.list(userId, query)
  }

  /** 仅在用户没有任何项目时创建默认汽车项目，重复调用不会产生第二份。 */
  private createDefaultProject(userId: string): void {
    const seed = createCarSceneSeed(() => randomUUID())
    this.repository.create(userId, {
      name: DEFAULT_PROJECT_NAME,
      description: DEFAULT_PROJECT_DESCRIPTION,
      objects: seed.objects,
      camera: seed.camera,
    })
  }

  create(userId: string, input: CreateProjectDto): Project {
    if (input.objects?.some((object) => object.type === 'importedMesh')) {
      throw ApiError.validation('请先创建并保存项目，再向项目导入模型资源')
    }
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
    this.findById(id, userId)
    for (const object of input.objects ?? []) {
      if (
        object.type === 'importedMesh' &&
        (!object.assetId || this.assets.find(id, object.assetId)?.format !== 'glb')
      ) {
        throw ApiError.validation('导入模型必须引用当前项目内有效的 GLB 资源')
      }
    }
    const project = this.repository.update(id, userId, input)
    if (!project) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return project
  }

  /** 复制项目快照与资源文件；副本拥有独立 ID，不共享资源目录。 */
  duplicate(id: string, userId: string): Project {
    const source = this.findById(id, userId)
    const copy = this.repository.create(userId, {
      name: createCopyName(source.name),
      description: source.description,
      objects: source.objects,
      camera: source.camera,
    })
    try {
      this.assets.duplicateProject(id, copy.id)
    } catch (error) {
      this.repository.remove(copy.id, userId)
      throw error
    }
    return copy
  }

  remove(id: string, userId: string): void {
    if (!this.repository.remove(id, userId)) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    // 项目快照与模型资源分开存储，删除项目时由服务层协调清理资源目录。
    this.assets.removeProject(id)
  }
}
