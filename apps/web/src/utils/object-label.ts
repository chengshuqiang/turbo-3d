import { PRIMITIVE_LABELS, findPresetModel, isPrimitiveType } from '@3d-studio/shared'
import type { SceneObject } from '@3d-studio/shared'
import { IMPORTED_MESH_TYPE_LABEL, PRESET_MESH_TYPE_LABEL } from '@/constant'

/**
 * 对象类型文案：基础几何体取共享标签，导入模型与预设模型用固定名称。
 * 预设模型优先展示具体预设名（如「戏台·屋顶」），未知预设回退为通用文案。
 */
export function getObjectTypeLabel(object: SceneObject): string {
  if (isPrimitiveType(object.type)) {
    return PRIMITIVE_LABELS[object.type]
  }
  if (object.type !== 'presetMesh' || !object.presetId) {
    return IMPORTED_MESH_TYPE_LABEL
  }
  return findPresetModel(object.presetId)?.label ?? PRESET_MESH_TYPE_LABEL
}
