import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import {
  DEFAULT_OBJECT_COLOR,
  MAX_SCENE_ASSET_BYTES,
  OBJECT_NAME_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
} from '@3d-studio/shared'
import type { SceneObject } from '@3d-studio/shared'
import { createProject, deleteProject, updateProject, uploadProjectAsset } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { useProjectStore } from '@/stores/use-project-store'
import { createSceneObjectId } from '@/utils/id'
import { createImportedSceneObjects } from '@/utils/imported-mesh'
import { sanitizeName } from '@/utils/text'
import { createDefaultTransform } from '@/utils/transform'
import { EXPORT_URL_REVOKE_DELAY_MS } from '@/constant'
import type { GlbInspection } from '@/types'
import {
  EXPORT_SCENE_FILE_NAME,
  EXPORT_SELECTION_FILE_NAME,
  GLB_FILE_EXTENSION,
  GLB_MIME_TYPE,
  IMPORT_OBJECT_FALLBACK_NAME,
  IMPORT_PROJECT_DESCRIPTION,
  IMPORT_PROJECT_FALLBACK_NAME,
} from '@/pages/workspace/constant'
import type { ExportScope, GlbTransferApi, GlbTransferOptions } from '@/pages/workspace/types'

/** 扫描不到网格时（例如只有线/点）退回整文件单对象，保持旧行为。 */
function createWholeFileObject(assetId: string, name: string): SceneObject {
  return {
    id: createSceneObjectId(),
    name,
    type: 'importedMesh',
    assetId,
    visible: true,
    color: DEFAULT_OBJECT_COLOR,
    transform: createDefaultTransform('box', 0),
  }
}

function notifyImportResult(
  inspection: GlbInspection,
  importedCount: number,
  projectName: string,
): void {
  ElMessage.success(`已创建项目「${projectName}」并导入 ${importedCount} 个模型对象`)
  if (inspection.meshes.length > importedCount) {
    ElMessage.warning(
      `模型包含 ${inspection.meshes.length} 个网格，超过单个场景的对象上限，仅导入前 ${importedCount} 个`,
    )
  }
  if (inspection.skippedSkinnedCount > 0) {
    ElMessage.warning(`已跳过 ${inspection.skippedSkinnedCount} 个蒙皮网格，拆分后会丢失骨骼姿态`)
  }
}

/**
 * GLB 导入导出钩子：导入会先建项目再上传资源并写回场景，失败时回滚已创建的项目。
 * 组件只触发动作，不接触请求与文件处理细节。
 */
export function useGlbTransfer(options: GlbTransferOptions): GlbTransferApi {
  const store = useProjectStore()
  const isImporting = ref(false)
  const isExporting = ref(false)

  async function importFile(file: File): Promise<void> {
    if (
      !file.name.toLowerCase().endsWith(GLB_FILE_EXTENSION) ||
      file.size > MAX_SCENE_ASSET_BYTES
    ) {
      ElMessage.error(`仅支持不超过 ${MAX_SCENE_ASSET_BYTES / 1024 / 1024} MB 的 GLB 文件`)
      return
    }

    isImporting.value = true
    let createdProjectId: string | null = null
    try {
      const viewport = options.viewportRef.value
      if (!viewport) {
        throw new Error('3D 视口尚未就绪')
      }
      const inspection = await viewport.inspectGlb(await file.arrayBuffer())

      const rawName = file.name.replace(/\.glb$/i, '')
      const projectName = sanitizeName(
        rawName,
        PROJECT_NAME_MAX_LENGTH,
        IMPORT_PROJECT_FALLBACK_NAME,
      )
      const objectName = sanitizeName(rawName, OBJECT_NAME_MAX_LENGTH, IMPORT_OBJECT_FALLBACK_NAME)
      const project = await createProject({
        name: projectName,
        description: IMPORT_PROJECT_DESCRIPTION,
      })
      createdProjectId = project.id

      const asset = await uploadProjectAsset(project.id, file)
      const importedObjects =
        inspection.meshes.length > 0
          ? createImportedSceneObjects(inspection.meshes, asset.id, objectName)
          : [createWholeFileObject(asset.id, objectName)]
      const updated = await updateProject(project.id, { objects: importedObjects })

      store.loadProject(updated)
      store.selectObject(importedObjects[0]?.id ?? null)
      viewport.applyCameraState(updated.camera)
      options.onImported()
      notifyImportResult(inspection, importedObjects.length, updated.name)
    } catch (error) {
      if (createdProjectId) {
        try {
          await deleteProject(createdProjectId)
        } catch {
          // 清理失败时保留错误提示，避免掩盖原始导入错误
        }
      }
      ElMessage.error(describeError(error))
    } finally {
      isImporting.value = false
    }
  }

  async function exportGlb(scope: ExportScope): Promise<void> {
    isExporting.value = true
    try {
      const data = await options.viewportRef.value?.exportGlb(
        scope === 'selected' ? (store.selectedId ?? undefined) : undefined,
      )
      if (!data) {
        throw new Error('3D 视口尚未就绪')
      }
      const blob = new Blob([data], { type: GLB_MIME_TYPE })
      const url = URL.createObjectURL(blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = scope === 'scene' ? EXPORT_SCENE_FILE_NAME : EXPORT_SELECTION_FILE_NAME
      anchor.click()
      window.setTimeout(() => URL.revokeObjectURL(url), EXPORT_URL_REVOKE_DELAY_MS)
      ElMessage.success(scope === 'scene' ? '当前场景已导出为 GLB' : '所选模型已导出为 GLB')
    } catch (error) {
      ElMessage.error(describeError(error))
    } finally {
      isExporting.value = false
    }
  }

  return { isImporting, isExporting, importFile, exportGlb }
}
