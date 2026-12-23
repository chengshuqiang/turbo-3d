import { z } from 'zod'
import {
  DEFAULT_PROJECT_VISIBILITY,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_VISIBILITIES,
  SCENE_MAX_GROUPS,
  SCENE_MAX_OBJECTS,
} from '@3d-studio/shared'
import type { ProjectVisibility } from '@3d-studio/shared'
import {
  cameraSchema,
  sceneGroupSchema,
  sceneObjectSchema,
} from '@/modules/projects/dto/project-dto'
import type { ProjectEntity } from '@/modules/projects/models/project-entity'

export const PROJECT_FILE_FORMAT_VERSION = 1

export const projectFileSchema = z.strictObject({
  formatVersion: z.literal(PROJECT_FILE_FORMAT_VERSION),
  id: z.uuid(),
  userId: z.uuid().nullable(),
  isDefault: z.boolean().optional(),
  name: z.string().trim().min(1).max(PROJECT_NAME_MAX_LENGTH),
  description: z.string().max(PROJECT_DESCRIPTION_MAX_LENGTH),
  // 旧快照没有 visibility，读入时按私有补齐，避免历史项目被误公开或判为损坏。
  visibility: z
    .enum([...PROJECT_VISIBILITIES] as [ProjectVisibility, ...ProjectVisibility[]])
    .default(DEFAULT_PROJECT_VISIBILITY),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
  objects: z.array(sceneObjectSchema).max(SCENE_MAX_OBJECTS),
  // 旧快照没有 groups，读入时补空数组，避免历史项目因字段缺失被判为损坏。
  groups: z.array(sceneGroupSchema).max(SCENE_MAX_GROUPS).default([]),
  camera: cameraSchema.nullable(),
})

const legacyProjectPayloadSchema = z
  .object({
    objects: z.array(sceneObjectSchema).max(SCENE_MAX_OBJECTS),
    camera: cameraSchema.nullable().optional(),
  })
  .passthrough()

export type ProjectFile = z.infer<typeof projectFileSchema>

/** 转换旧 SQLite 场景记录；无效数据会中止迁移，避免静默丢失模型。 */
export function legacyProjectToFile(row: ProjectEntity): ProjectFile {
  let rawPayload: unknown
  try {
    rawPayload = JSON.parse(row.data) as unknown
  } catch (error) {
    throw new Error(`旧项目 ${row.id} 的场景 JSON 无法解析`, { cause: error })
  }

  const payload = legacyProjectPayloadSchema.safeParse(rawPayload)
  if (!payload.success) {
    throw new Error(`旧项目 ${row.id} 的场景数据不合法`, { cause: payload.error })
  }

  return projectFileSchema.parse({
    formatVersion: PROJECT_FILE_FORMAT_VERSION,
    id: row.id,
    userId: row.user_id,
    name: row.name,
    description: row.description,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    objects: payload.data.objects,
    camera: payload.data.camera ?? null,
  })
}
