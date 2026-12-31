import { DEFAULT_OBJECT_COLOR, OBJECT_NAME_MAX_LENGTH, SCENE_MAX_OBJECTS } from '@3d-studio/shared'
import type { SceneObject } from '@3d-studio/shared'
import { IMPORTED_MESH_FALLBACK_NAME } from '@/constant'
import type { GlbMeshDescriptor } from '@/types'
import { createSceneObjectId } from '@/utils/id'
import { sanitizeName } from '@/utils/text'
import { clampSceneTransform } from '@/utils/transform'
import { createVec3 } from '@/utils/vector'

/**
 * 把 GLB 中扫描到的网格转换成独立场景对象，实现“导入即拆分”。
 *
 * 仅持久化世界位置：网格自身的旋转与缩放在渲染时按 nodePath 从资源重新计算，
 * 既能保留原始姿态，又不会因为超出变换边界被截断而变形。
 */
export function createImportedSceneObjects(
  meshes: readonly GlbMeshDescriptor[],
  assetId: string,
  fallbackName: string,
): SceneObject[] {
  const usedNames = new Set<string>()
  return meshes.slice(0, SCENE_MAX_OBJECTS).map((mesh, index) => {
    const baseName = sanitizeName(
      mesh.name || `${fallbackName} ${index + 1}`,
      OBJECT_NAME_MAX_LENGTH,
      `${IMPORTED_MESH_FALLBACK_NAME} ${index + 1}`,
    )
    let name = baseName
    let suffix = 2
    while (usedNames.has(name)) {
      const suffixText = ` ${suffix}`
      name = `${sanitizeName(baseName, OBJECT_NAME_MAX_LENGTH - suffixText.length, baseName)}${suffixText}`
      suffix += 1
    }
    usedNames.add(name)

    return {
      id: createSceneObjectId(),
      name,
      type: 'importedMesh',
      assetId,
      nodePath: mesh.nodePath,
      visible: true,
      color: DEFAULT_OBJECT_COLOR,
      transform: clampSceneTransform({
        position: mesh.position,
        rotation: createVec3(),
        scale: createVec3(1, 1, 1),
      }),
    }
  })
}
