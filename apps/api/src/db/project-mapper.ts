import type { CameraState, SceneObject } from '@3d-studio/shared'
import type { ProjectEntity } from '../modules/projects/models/project-entity.js'
import type { ProjectDataPayload } from '../types/index.js'

/** 将内存中的场景数据序列化为 `data` 列内容。 */
export function serializePayload(objects: SceneObject[], camera: CameraState | null): string {
  return JSON.stringify({ objects, camera } satisfies ProjectDataPayload)
}

/**
 * 反序列化 `data` 列。历史数据或手工改写导致的损坏不应让整个列表接口失败，
 * 因此按“安全降级为空场景”处理。
 */
export function parsePayload(raw: string): ProjectDataPayload {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { objects: [], camera: null }
  }

  if (typeof parsed !== 'object' || parsed === null) {
    return { objects: [], camera: null }
  }

  const candidate = parsed as { objects?: unknown; camera?: unknown }
  const objects = Array.isArray(candidate.objects) ? (candidate.objects as SceneObject[]) : []
  const camera =
    typeof candidate.camera === 'object' && candidate.camera !== null
      ? (candidate.camera as CameraState)
      : null

  return { objects, camera }
}

/** 行 -> 列表项（不含对象明细）。 */
export function rowToSummary(row: ProjectEntity): {
  id: string
  name: string
  description: string
  objectCount: number
  createdAt: string
  updatedAt: string
} {
  const payload = parsePayload(row.data)
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    objectCount: payload.objects.length,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}
