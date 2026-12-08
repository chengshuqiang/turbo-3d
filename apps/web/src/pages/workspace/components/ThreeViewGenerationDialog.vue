<script setup lang="ts">
import { onBeforeUnmount, reactive, ref } from 'vue'
import {
  MAX_PROJECT_ASSET_COUNT,
  MAX_REFERENCE_IMAGE_BYTES,
  MAX_REFERENCE_IMAGE_DIMENSION,
} from '@3d-studio/shared'
import type { GenerationTaskResponse } from '@3d-studio/shared'
import { createProjectGenerationTask, uploadProjectAsset } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { MESSAGE_DISMISS_MS } from '@/constant'
import { ElMessage } from 'element-plus'

type ViewKey = 'front' | 'side' | 'top'

interface ViewInput {
  label: string
  file: File | null
  previewUrl: string | null
}

const props = defineProps<{
  modelValue: boolean
  projectId: string
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const views = reactive<Record<ViewKey, ViewInput>>({
  front: { label: '正视图', file: null, previewUrl: null },
  side: { label: '侧视图', file: null, previewUrl: null },
  top: { label: '俯视图', file: null, previewUrl: null },
})
const isSubmitting = ref(false)
const task = ref<GenerationTaskResponse | null>(null)

async function readImageDimensions(file: File): Promise<{ width: number; height: number } | null> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const isPng =
    bytes.length >= 24 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47
  if (isPng) {
    return { width: view.getUint32(16), height: view.getUint32(20) }
  }
  if (bytes.length < 12 || bytes[0] !== 0xff || bytes[1] !== 0xd8) {
    return null
  }
  let offset = 2
  while (offset + 4 < bytes.length - 2) {
    if (bytes[offset] !== 0xff) {
      return null
    }
    const marker = bytes[offset + 1]
    if (marker === 0xda) {
      return null
    }
    const length = view.getUint16(offset + 2)
    if (length < 2 || offset + 2 + length > bytes.length) {
      return null
    }
    if (marker >= 0xc0 && marker <= 0xc3 && length >= 7) {
      return {
        height: view.getUint16(offset + 5),
        width: view.getUint16(offset + 7),
      }
    }
    offset += 2 + length
  }
  return null
}

function revokePreview(view: ViewInput): void {
  if (view.previewUrl) {
    URL.revokeObjectURL(view.previewUrl)
    view.previewUrl = null
  }
}

async function handleFileChange(key: ViewKey, event: Event): Promise<void> {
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
    const dimensions = await readImageDimensions(file)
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

function removeFile(key: ViewKey): void {
  revokePreview(views[key])
  views[key].file = null
  task.value = null
}

async function submitGeneration(): Promise<void> {
  const entries = Object.entries(views) as [ViewKey, ViewInput][]
  const missing = entries.find(([, view]) => !view.file)
  if (missing) {
    ElMessage.warning(`请先上传${missing[1].label}`)
    return
  }

  isSubmitting.value = true
  task.value = null
  try {
    const uploaded = await Promise.all(
      entries.map(async ([, view]) => {
        const file = view.file
        if (!file) {
          throw new Error('三视图不完整')
        }
        return uploadProjectAsset(props.projectId, file)
      }),
    )
    task.value = await createProjectGenerationTask(props.projectId, {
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
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="从三视图生成 3D 模型"
    width="min(720px, 94vw)"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <p class="generation-note">
      上传正视图、侧视图和俯视图（PNG/JPEG，每张最大 10 MB、边长不超过
      {{ MAX_REFERENCE_IMAGE_DIMENSION }} 像素；单项目最多
      {{ MAX_PROJECT_ASSET_COUNT }} 个文件资源）。 当前尚未配置真实 3D 生成服务；
      提交会校验并保存图片，任务将明确返回失败状态，不会伪造模型。
    </p>
    <div class="view-grid">
      <section v-for="(view, key) in views" :key="key" class="view-card">
        <h3>{{ view.label }}</h3>
        <img v-if="view.previewUrl" :src="view.previewUrl" :alt="`${view.label}预览`" />
        <div v-else class="view-placeholder">尚未选择图片</div>
        <div class="view-actions">
          <label class="view-upload">
            {{ view.file ? '替换图片' : '选择图片' }}
            <input
              type="file"
              accept="image/png,image/jpeg"
              @change="handleFileChange(key, $event)"
            />
          </label>
          <el-button v-if="view.file" link type="danger" @click="removeFile(key)">移除</el-button>
        </div>
        <small v-if="view.file">{{ view.file.name }}</small>
      </section>
    </div>
    <el-alert
      v-if="task"
      class="task-result"
      :title="`任务 ${task.id}：${task.status === 'failed' ? '失败' : task.status}`"
      type="warning"
      :closable="false"
      show-icon
    >
      {{ task.message }}
    </el-alert>
    <template #footer>
      <el-button @click="emit('update:modelValue', false)">关闭</el-button>
      <el-button type="primary" :loading="isSubmitting" @click="submitGeneration">
        校验并提交任务
      </el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.generation-note {
  margin: 0 0 16px;
  color: var(--app-text-secondary);
  font-size: 13px;
  line-height: 1.6;
}

.view-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.view-card {
  display: grid;
  align-content: start;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--app-border);
  border-radius: 10px;
}

.view-card h3 {
  margin: 0;
  font-size: 13px;
}

.view-card img,
.view-placeholder {
  display: grid;
  width: 100%;
  height: 130px;
  object-fit: contain;
  place-items: center;
  background: var(--app-viewport-bg);
  border-radius: 6px;
  color: var(--app-text-secondary);
  font-size: 12px;
}

.view-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.view-upload {
  color: var(--primary-color);
  font-size: 12px;
  cursor: pointer;
}

.view-upload input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  clip: rect(0, 0, 0, 0);
}

.view-upload:focus-within {
  outline: 2px solid var(--primary-color);
}

.view-card small {
  overflow: hidden;
  color: var(--app-text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-result {
  margin-top: 16px;
}

@media (max-width: 620px) {
  .view-grid {
    grid-template-columns: 1fr;
  }
}
</style>
