import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { CreateProjectInput, Project, UpdateProjectInput } from '@3d-studio/shared'
import { writeJsonFileAtomically } from '../../../common/json-file.js'
import type { ProjectListQuery, ProjectListResult } from '../../../types/index.js'
import {
  PROJECT_FILE_FORMAT_VERSION,
  legacyProjectToFile,
  projectFileSchema,
} from '../models/project-file.js'
import type { ProjectFile } from '../models/project-file.js'
import type { ProjectEntity } from '../models/project-entity.js'

const PROJECT_FILE_EXTENSION = '.json'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export interface FirstUserLookup {
  findFirstUserId(): string | null
}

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
      .filter((project) => project.userId === userId)
      .sort(
        (left, right) =>
          right.updatedAt.localeCompare(left.updatedAt) || left.id.localeCompare(right.id),
      )

    return {
      items: projects
        .slice(query.offset, query.offset + query.limit)
        .map((project) => this.toSummary(project)),
      total: projects.length,
    }
  }

  findById(id: string, userId: string): Project | null {
    this.claimUnownedProjectsForFirstUser(userId)
    const project = this.readProject(id)
    return project?.userId === userId ? this.toProject(project) : null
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
      objects: input.objects ?? [],
      camera: input.camera ?? null,
      createdAt: now,
      updatedAt: now,
    })
    this.writeProject(project)
    return this.toProject(project)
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
      objects: input.objects ?? existing.objects,
      camera: input.camera === undefined ? existing.camera : input.camera,
      updatedAt: new Date().toISOString(),
    })
    this.writeProject(updated)
    return this.toProject(updated)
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
    fs.mkdirSync(this.projectsDir, { recursive: true, mode: 0o700 })
  }

  private readProjectFile(filePath: string): ProjectFile {
    let raw: unknown
    try {
      raw = JSON.parse(fs.readFileSync(filePath, 'utf8')) as unknown
    } catch (error) {
      throw new Error(`项目文件 ${path.basename(filePath)} 不是有效 JSON`, { cause: error })
    }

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

  private toProject(project: ProjectFile): Project {
    return {
      ...this.toSummary(project),
      objects: project.objects,
      camera: project.camera,
    }
  }

  private toSummary(project: ProjectFile) {
    return {
      id: project.id,
      name: project.name,
      description: project.description,
      objectCount: project.objects.length,
      createdAt: project.createdAt,
      updatedAt: project.updatedAt,
    }
  }
}

export type { ProjectListResult, ProjectListQuery }
