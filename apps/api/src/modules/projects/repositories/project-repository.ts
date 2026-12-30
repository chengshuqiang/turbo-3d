import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { DEFAULT_PROJECT_VISIBILITY } from '@3d-studio/shared'
import type {
  CreateProjectInput,
  Project,
  ProjectListScope,
  UpdateProjectInput,
} from '@3d-studio/shared'
import { ensureDirectory, readJsonFile, writeJsonFileAtomically } from '@3d-studio/utils/node'
import type { ProjectListQuery, ProjectListResult } from '@/types/index'
import {
  PROJECT_FILE_FORMAT_VERSION,
  legacyProjectToFile,
  projectFileSchema,
} from '@/modules/projects/models/project-file'
import type { ProjectFile } from '@/modules/projects/models/project-file'
import type { ProjectEntity } from '@/modules/projects/models/project-entity'
import type { FirstUserLookup } from '@/modules/projects/types'

const PROJECT_FILE_EXTENSION = '.json'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

/** 场景项目以独立 JSON 文件持久化。 */
export class ProjectRepository {
  private readonly projectsDir: string
  private readonly users: FirstUserLookup

  constructor(projectsDir: string, users: FirstUserLookup) {
    this.projectsDir = projectsDir
    this.users = users
    this.ensureProjectsDirectory()
  }

  list(userId: string, query: ProjectListQuery): ProjectListResult {
    this.claimUnownedProjectsForFirstUser(userId)
    const projects = this.readAllProjects()
      .filter((project) => this.isListable(project, userId, query.scope))
      .sort(
        (left, right) =>
          right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
      )

    return {
      items: projects
        .slice(query.offset, query.offset + query.limit)
        .map((project) => this.toSummary(project, userId)),
      total: projects.length,
    }
  }

  /** 当前用户拥有的项目数量；默认项目只在“自己的项目数为 0”时创建。 */
  countOwn(userId: string): number {
    this.claimUnownedProjectsForFirstUser(userId)
    return this.readAllProjects().filter((project) => project.userId === userId).length
  }

  findById(id: string, userId: string): Project | null {
    this.claimUnownedProjectsForFirstUser(userId)
    const project = this.readProject(id)
    return project?.userId === userId ? this.toProject(project, userId) : null
  }

  /**
   * 读取“当前用户可查看”的项目：自己的项目或他人公开的项目。
   * 写入、删除与复制仍必须走 `findById`，保证只有所有者能改。
   */
  findViewableById(id: string, userId: string): Project | null {
    this.claimUnownedProjectsForFirstUser(userId)
    const project = this.readProject(id)
    if (!project || !this.isViewable(project, userId)) {
      return null
    }
    return this.toProject(project, userId)
  }

  create(userId: string, input: CreateProjectInput): Project {
    this.claimUnownedProjectsForFirstUser(userId)
    const now = new Date().toISOString()
    const project = projectFileSchema.parse({
      formatVersion: PROJECT_FILE_FORMAT_VERSION,
      id: randomUUID(),
      userId,
      name: input.name,
      description: input.description ?? '',
      visibility: input.visibility ?? DEFAULT_PROJECT_VISIBILITY,
      objects: input.objects ?? [],
      groups: input.groups ?? [],
      camera: input.camera ?? null,
      createdAt: now,
      updatedAt: now,
    })
    this.writeProject(project)
    return this.toProject(project, userId)
  }

  /** 部分更新：未提供的字段沿用当前 JSON 文件中的值。 */
  update(id: string, userId: string, input: UpdateProjectInput): Project | null {
    this.claimUnownedProjectsForFirstUser(userId)
    const existing = this.readProject(id)
    if (!existing || existing.userId !== userId) {
      return null
    }

    const updated = projectFileSchema.parse({
      ...existing,
      name: input.name ?? existing.name,
      description: input.description ?? existing.description,
      visibility: input.visibility ?? existing.visibility,
      objects: input.objects ?? existing.objects,
      groups: input.groups ?? existing.groups,
      camera: input.camera === undefined ? existing.camera : input.camera,
      updatedAt: new Date().toISOString(),
    })
    this.writeProject(updated)
    return this.toProject(updated, userId)
  }

  remove(id: string, userId: string): boolean {
    this.claimUnownedProjectsForFirstUser(userId)
    const project = this.readProject(id)
    if (!project || project.userId !== userId) {
      return false
    }
    fs.unlinkSync(this.filePath(project.id))
    return true
  }

  importLegacyProjects(rows: readonly ProjectEntity[]): void {
    for (const row of rows) {
      const destination = this.filePath(row.id)
      if (fs.existsSync(destination)) {
        this.readProjectFile(destination)
        continue
      }
      this.writeProject(legacyProjectToFile(row))
    }
  }

  isHealthy(): boolean {
    try {
      this.ensureProjectsDirectory()
      fs.accessSync(this.projectsDir, fs.constants.R_OK | fs.constants.W_OK)
      return true
    } catch {
      return false
    }
  }

  private claimUnownedProjectsForFirstUser(userId: string): void {
    if (this.users.findFirstUserId() !== userId) {
      return
    }

    for (const project of this.readAllProjects()) {
      if (project.userId === null) {
        this.writeProject({ ...project, userId })
      }
    }
  }

  private readAllProjects(): ProjectFile[] {
    this.ensureProjectsDirectory()
    return fs
      .readdirSync(this.projectsDir, { withFileTypes: true })
      .filter(
        (entry) =>
          entry.isFile() && path.extname(entry.name).toLowerCase() === PROJECT_FILE_EXTENSION,
      )
      .map((entry) => this.readProjectFile(path.join(this.projectsDir, entry.name)))
  }

  private readProject(id: string): ProjectFile | null {
    if (!UUID_PATTERN.test(id)) {
      return null
    }
    this.ensureProjectsDirectory()
    const filePath = this.filePath(id)
    return fs.existsSync(filePath) ? this.readProjectFile(filePath) : null
  }

  private ensureProjectsDirectory(): void {
    ensureDirectory(this.projectsDir)
  }

  private readProjectFile(filePath: string): ProjectFile {
    const raw = readJsonFile<unknown>(filePath, '项目文件')

    const parsed = projectFileSchema.safeParse(raw)
    if (!parsed.success) {
      throw new Error(`项目文件 ${path.basename(filePath)} 结构无效`, { cause: parsed.error })
    }
    if (path.basename(filePath) !== `${parsed.data.id}${PROJECT_FILE_EXTENSION}`) {
      throw new Error(`项目文件名与其中的 ID 不匹配：${path.basename(filePath)}`)
    }
    return parsed.data
  }

  private writeProject(project: ProjectFile): void {
    const validated = projectFileSchema.parse(project)
    writeJsonFileAtomically(this.filePath(validated.id), validated)
  }

  private filePath(id: string): string {
    if (!UUID_PATTERN.test(id)) {
      throw new Error(`项目 ID 不合法，无法生成文件名：${id}`)
    }
    return path.join(this.projectsDir, `${id}${PROJECT_FILE_EXTENSION}`)
  }

  private toProject(project: ProjectFile, userId: string): Project {
    const groups = this.normalizeGroupParents(project.groups)
    return {
      ...this.toSummary(project, userId),
      objects: this.dropDanglingGroupReferences(project.objects, groups),
      groups,
      camera: project.camera,
    }
  }

  /**
   * 嵌套组的历史快照可能指向已删除的父组，或形成父子环。
   * 读入时把这类 `parentGroupId` 丢掉，让受影响的组回到根级，避免层级渲染与变换合成无限递归。
   */
  private normalizeGroupParents(groups: ProjectFile['groups']): ProjectFile['groups'] {
    const parentById = new Map(groups.map((group) => [group.id, group.parentGroupId]))
    const withoutParent = (group: ProjectFile['groups'][number]) => {
      const { parentGroupId: _invalidParentGroupId, ...rest } = group
      return rest
    }
    return groups.map((group) => {
      if (group.parentGroupId === undefined || !parentById.has(group.parentGroupId)) {
        return group.parentGroupId === undefined ? group : withoutParent(group)
      }
      const visited = new Set([group.id])
      let parentId: string | undefined = group.parentGroupId
      while (parentId !== undefined) {
        if (visited.has(parentId)) {
          return withoutParent(group)
        }
        visited.add(parentId)
        parentId = parentById.get(parentId)
      }
      return group
    })
  }

  /**
   * 旧快照可能给对象写了 `groupId` 却没有对应的组（历史数据只有 `groupName`），
   * 读出来时丢掉悬空引用，让这些对象按“未分组”正常展示，而不是让后续保存被校验拒绝。
   */
  private dropDanglingGroupReferences(
    objects: ProjectFile['objects'],
    groups: ProjectFile['groups'],
  ): ProjectFile['objects'] {
    const groupIds = new Set(groups.map((group) => group.id))
    return objects.map((object) => {
      if (object.groupId === undefined || groupIds.has(object.groupId)) {
        return object
      }
      const { groupId: _danglingGroupId, ...rest } = object
      return rest
    })
  }

  /** 列表可见性：`own` 只列自己的，`visible` 额外列出他人的公开项目，`public` 只列公开项目。 */
  private isListable(project: ProjectFile, userId: string, scope: ProjectListScope): boolean {
    if (scope === 'own') {
      return project.userId === userId
    }
    if (scope === 'public') {
      return project.visibility === 'public'
    }
    return this.isViewable(project, userId)
  }

  /** 所有者可查看自己的任何项目，其他用户只能查看公开项目。 */
  private isViewable(project: ProjectFile, userId: string): boolean {
    return project.userId === userId || project.visibility === 'public'
  }

  private toSummary(project: ProjectFile, userId: string) {
    return {
      id: project.id,
      name: project.name,
      description: project.description,
      objectCount: project.objects.length,
      visibility: project.visibility,
      ownedByMe: project.userId === userId,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    }
  }
}

export type { ProjectListResult, ProjectListQuery }
