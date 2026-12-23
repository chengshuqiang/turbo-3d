import { randomUUID } from 'node:crypto'
import type { CreateProjectDto, UpdateProjectDto } from '@/modules/projects/dto/project-dto'
import { ApiError } from '@/common/api-error'
import type { ProjectRepository } from '@/modules/projects/repositories/project-repository'
import type { ProjectListQuery, ProjectListResult } from '@/types/index'
import type { Project, SceneGroup, SceneObject } from '@3d-studio/shared'
import { createCarSceneSeed, GROUP_MAX_DEPTH, PROJECT_NAME_MAX_LENGTH } from '@3d-studio/shared'
import type { ProjectAssetRepository } from '@/modules/projects/repositories/project-asset-repository'

const DEFAULT_PROJECT_NAME = '我的汽车'
const DEFAULT_PROJECT_DESCRIPTION =
  '默认 3D 汽车项目：车身、车顶、车窗、车轮、车灯和保险杠均可选中编辑。'
const COPY_NAME_SUFFIX = ' 副本'

function createCopyName(name: string): string {
  const base = name.slice(0, PROJECT_NAME_MAX_LENGTH - COPY_NAME_SUFFIX.length).trimEnd()
  return `${base}${COPY_NAME_SUFFIX}`
}

/**
 * 组是一等场景实体：成员对象的 `groupId` 必须指向本场景已存在的组，
 * 嵌套组的 `parentGroupId` 也必须存在、不成环且不超过嵌套上限。
 */
function assertSceneGroups(objects: readonly SceneObject[], groups: readonly SceneGroup[]): void {
  const groupIds = new Set(groups.map((group) => group.id))
  if (groupIds.size !== groups.length) {
    throw ApiError.validation('组 ID 不能重复')
  }
  const parentById = new Map(groups.map((group) => [group.id, group.parentGroupId]))
  for (const group of groups) {
    if (group.parentGroupId === undefined) {
      continue
    }
    if (group.parentGroupId === group.id) {
      throw ApiError.validation(`组「${group.name}」不能作为自己的父组`)
    }
    if (!groupIds.has(group.parentGroupId)) {
      throw ApiError.validation(`组「${group.name}」引用了不存在的父组`)
    }
  }
  for (const group of groups) {
    const visited = new Set([group.id])
    let depth = 1
    let parentId = parentById.get(group.id)
    while (parentId !== undefined) {
      if (visited.has(parentId)) {
        throw ApiError.validation(`组「${group.name}」的父子关系存在循环引用`)
      }
      visited.add(parentId)
      depth += 1
      if (depth > GROUP_MAX_DEPTH) {
        throw ApiError.validation(`组嵌套层数不能超过 ${GROUP_MAX_DEPTH} 层`)
      }
      parentId = parentById.get(parentId)
    }
  }
  const dangling = objects.find(
    (object) => object.groupId !== undefined && !groupIds.has(object.groupId),
  )
  if (dangling) {
    throw ApiError.validation(`对象「${dangling.name}」引用了不存在的组`)
  }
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
    // 默认项目按“自己的项目数”判断：即便场景库里已有他人的公开项目，新用户仍会得到默认汽车项目。
    const ownCount = query.scope === 'own' ? result.total : this.repository.countOwn(userId)
    if (ownCount > 0 || query.offset > 0 || this.defaultProjectPending.has(userId)) {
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
      groups: seed.groups,
      camera: seed.camera,
    })
  }

  create(userId: string, input: CreateProjectDto): Project {
    if (input.objects?.some((object) => object.type === 'importedMesh')) {
      throw ApiError.validation('请先创建并保存项目，再向项目导入模型资源')
    }
    assertSceneGroups(input.objects ?? [], input.groups ?? [])
    return this.repository.create(userId, input)
  }

  findById(id: string, userId: string): Project {
    const project = this.repository.findById(id, userId)
    if (!project) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return project
  }

  /**
   * 读取可查看的项目：所有者本人或他人公开的场景均返回，用于只读查看页与资源下载。
   * 私有项目的非所有者一律得到 404，不区分“不存在”与“无权访问”。
   */
  findViewableById(id: string, userId: string): Project {
    const project = this.repository.findViewableById(id, userId)
    if (!project) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return project
  }

  update(id: string, userId: string, input: UpdateProjectDto): Project {
    const existing = this.findById(id, userId)
    for (const object of input.objects ?? []) {
      if (
        object.type === 'importedMesh' &&
        (!object.assetId || this.assets.find(id, object.assetId)?.format !== 'glb')
      ) {
        throw ApiError.validation('导入模型必须引用当前项目内有效的 GLB 资源')
      }
    }
    // 部分更新语义：未传入的字段沿用现有值，再按合并后的完整场景校验组引用。
    assertSceneGroups(input.objects ?? existing.objects, input.groups ?? existing.groups)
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
      visibility: source.visibility,
      objects: source.objects,
      groups: source.groups,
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
