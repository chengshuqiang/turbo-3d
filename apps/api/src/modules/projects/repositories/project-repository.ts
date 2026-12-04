import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import type {
  CameraState,
  CreateProjectInput,
  Project,
  SceneObject,
  UpdateProjectInput,
} from '@3d-studio/shared'
import { parsePayload, rowToSummary, serializePayload } from '../../../db/project-mapper.js'
import { withReadTransaction, withTransaction } from '../../../db/database.js'
import type { ProjectEntity } from '../models/project-entity.js'
import type { ProjectListQuery, ProjectListResult } from '../../../types/index.js'
const PROJECT_COLUMNS = 'id, user_id, name, description, data, created_at, updated_at'
const LIST_SQL = `SELECT ${PROJECT_COLUMNS} FROM projects WHERE user_id = ? ORDER BY updated_at DESC, id ASC LIMIT ? OFFSET ?`
const COUNT_SQL = 'SELECT COUNT(*) AS total FROM projects WHERE user_id = ?'
const FIND_SQL = `SELECT ${PROJECT_COLUMNS} FROM projects WHERE id = ? AND user_id = ?`
const INSERT_SQL = `INSERT INTO projects (${PROJECT_COLUMNS}) VALUES (?, ?, ?, ?, ?, ?, ?)`
const UPDATE_SQL =
  'UPDATE projects SET name = ?, description = ?, data = ?, updated_at = ? WHERE id = ? AND user_id = ?'
const DELETE_SQL = 'DELETE FROM projects WHERE id = ? AND user_id = ?'

/** 项目数据访问层：只负责 SQL 与行映射，不含 HTTP 语义。 */
export class ProjectRepository {
  private readonly db: DatabaseSync

  constructor(db: DatabaseSync) {
    this.db = db
  }

  list(userId: string, query: ProjectListQuery): ProjectListResult {
    return withReadTransaction(this.db, () => {
      const countRow = this.db.prepare(COUNT_SQL).get(userId) as
        { total?: number | bigint } | undefined
      const total = Number(countRow?.total ?? 0)
      const rows = this.db
        .prepare(LIST_SQL)
        .all(userId, query.limit, query.offset) as unknown as ProjectEntity[]
      return { items: rows.map(rowToSummary), total }
    })
  }

  findById(id: string, userId: string): Project | null {
    const row = this.db.prepare(FIND_SQL).get(id, userId) as ProjectEntity | undefined
    return row ? this.toProject(row) : null
  }

  create(userId: string, input: CreateProjectInput): Project {
    const now = new Date().toISOString()
    const row: ProjectEntity = {
      id: randomUUID(),
      user_id: userId,
      name: input.name,
      description: input.description ?? '',
      data: serializePayload(input.objects ?? [], input.camera ?? null),
      created_at: now,
      updated_at: now,
    }
    this.db
      .prepare(INSERT_SQL)
      .run(row.id, row.user_id, row.name, row.description, row.data, row.created_at, row.updated_at)
    return this.toProject(row)
  }

  /** 部分更新：未提供的字段沿用数据库中的当前值。 */
  update(id: string, userId: string, input: UpdateProjectInput): Project | null {
    return withTransaction(this.db, () => {
      const existing = this.findById(id, userId)
      if (!existing) {
        return null
      }

      const objects: SceneObject[] = input.objects ?? existing.objects
      const camera: CameraState | null = input.camera === undefined ? existing.camera : input.camera
      const updatedAt = new Date().toISOString()

      this.db
        .prepare(UPDATE_SQL)
        .run(
          input.name ?? existing.name,
          input.description ?? existing.description,
          serializePayload(objects, camera),
          updatedAt,
          id,
          userId,
        )

      return {
        ...existing,
        name: input.name ?? existing.name,
        description: input.description ?? existing.description,
        objects,
        camera,
        objectCount: objects.length,
        updatedAt,
      }
    })
  }

  remove(id: string, userId: string): boolean {
    const result = this.db.prepare(DELETE_SQL).run(id, userId)
    return Number(result.changes) > 0
  }

  private toProject(row: ProjectEntity): Project {
    const payload = parsePayload(row.data)
    return {
      ...rowToSummary(row),
      objects: payload.objects,
      camera: payload.camera,
    }
  }
}

export type { ProjectListResult, ProjectListQuery }
