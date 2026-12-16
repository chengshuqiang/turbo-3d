import { onBeforeUnmount, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { MAX_REFERENCE_IMAGE_BYTES, MAX_REFERENCE_IMAGE_DIMENSION } from '@3d-studio/shared'
import type { GenerationTaskResponse } from '@3d-studio/shared'
import { createProjectGenerationTask, uploadProjectAsset } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { MESSAGE_DISMISS_MS } from '@/constant'
import { readImageDimensions } from '@/utils/image'
import { THREE_VIEW_FIELDS } from '@/pages/workspace/constant'
import type {
  ThreeViewGenerationApi,
  ThreeViewGenerationOptions,
  ThreeViewInput,
  ThreeViewInputs,
  ThreeViewKey,
} from '@/pages/workspace/types'

function createViewState(): ThreeViewInputs {
  return Object.fromEntries(
    THREE_VIEW_FIELDS.map((field) => [
      field.key,
      { label: field.label, file: null, previewUrl: null },
    ]),
  ) as ThreeViewInputs
}

function revokePreview(view: ThreeViewInput): void {
  if (view.previewUrl) {
    URL.revokeObjectURL(view.previewUrl)
    view.previewUrl = null
  }
}

/**
 * 三视图生成钩子：图片校验、预览地址生命周期与任务提交。
 * 预览用的 ObjectURL 在卸载时统一释放，避免内存泄漏。
 */
export function useThreeViewGeneration(
  options: ThreeViewGenerationOptions,
): ThreeViewGenerationApi {
  const views = reactive(createViewState())
  const isSubmitting = ref(false)
  const task = ref<GenerationTaskResponse | null>(null)

  async function handleFileChange(key: ThreeViewKey, event: Event): Promise<void> {
    const input = event.target
    if (!(input instanceof HTMLInputElement)) {
      return
    }
    const file = input.files?.[0]
    input.value = ''
    if (!file) {
      return
    }
    if (file.size === 0 || file.size > MAX_REFERENCE_IMAGE_BYTES) {
      ElMessage.error(`图片大小必须在 1 字节至 ${MAX_REFERENCE_IMAGE_BYTES / 1024 / 1024} MB 之间`)
      return
    }

    try {
      const dimensions = readImageDimensions(await file.arrayBuffer())
      if (!dimensions) {
        throw new Error('图片格式不受支持')
      }
      if (
        dimensions.width <= 0 ||
        dimensions.height <= 0 ||
        dimensions.width > MAX_REFERENCE_IMAGE_DIMENSION ||
        dimensions.height > MAX_REFERENCE_IMAGE_DIMENSION
      ) {
        ElMessage.error(`图片宽高必须在 1 至 ${MAX_REFERENCE_IMAGE_DIMENSION} 像素之间`)
        return
      }
      // 先解码一次确认图片可用，避免提交后才在服务端失败。
      const bitmap = await createImageBitmap(file)
      bitmap.close()

      const view = views[key]
      revokePreview(view)
      view.file = file
      view.previewUrl = URL.createObjectURL(file)
      task.value = null
    } catch {
      ElMessage.error(`${views[key].label}无法读取，请选择有效的 PNG 或 JPEG 图片`)
    }
  }

  function removeFile(key: ThreeViewKey): void {
    revokePreview(views[key])
    views[key].file = null
    task.value = null
  }

  async function submitGeneration(): Promise<void> {
    const entries = THREE_VIEW_FIELDS.map((field) => [field.key, views[field.key]] as const)
    const missing = entries.find(([, view]) => !view.file)
    if (missing) {
      ElMessage.warning(`请先上传${missing[1].label}`)
      return
    }

    isSubmitting.value = true
    task.value = null
    try {
      const projectId = options.projectId()
      const uploaded = await Promise.all(
        entries.map(async ([, view]) => {
          if (!view.file) {
            throw new Error('三视图不完整')
          }
          return uploadProjectAsset(projectId, view.file)
        }),
      )
      task.value = await createProjectGenerationTask(projectId, {
        frontAssetId: uploaded[0]!.id,
        sideAssetId: uploaded[1]!.id,
        topAssetId: uploaded[2]!.id,
      })
    } catch (error) {
      ElMessage({
        type: 'error',
        message: describeError(error),
        duration: MESSAGE_DISMISS_MS,
        showClose: true,
      })
    } finally {
      isSubmitting.value = false
    }
  }

  onBeforeUnmount(() => {
    Object.values(views).forEach(revokePreview)
  })

  return { views, isSubmitting, task, handleFileChange, removeFile, submitGeneration }
}
