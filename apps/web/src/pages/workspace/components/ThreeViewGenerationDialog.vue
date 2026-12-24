<script setup lang="ts">
import {
  MAX_PROJECT_ASSET_COUNT,
  MAX_REFERENCE_IMAGE_BYTES,
  MAX_REFERENCE_IMAGE_DIMENSION,
} from '@3d-studio/shared'
import { useThreeViewGeneration } from '@/pages/workspace/hooks/use-three-view-generation'

const props = defineProps<{
  modelValue: boolean
  projectId: string
}>()
const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const { views, isSubmitting, task, handleFileChange, removeFile, submitGeneration } =
  useThreeViewGeneration({ projectId: () => props.projectId })
</script>

<template>
  <el-dialog
    :model-value="modelValue"
    title="从三视图生成 3D 模型"
    width="min(720px, 94vw)"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <p class="generation-note">
      上传正视图、侧视图和俯视图（PNG/JPEG，每张最大
      {{ MAX_REFERENCE_IMAGE_BYTES / 1024 / 1024 }} MB、边长不超过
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
  margin: 0 0 var(--app-space-lg);
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
  line-height: 1.6;
}

.view-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: var(--app-space-md);
}

.view-card {
  display: grid;
  align-content: start;
  gap: var(--app-space-sm);
  min-width: 0;
  padding: var(--app-space-md);
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-control-radius);
}

.view-card h3 {
  margin: 0;
  font-size: var(--app-font-sm);
}

.view-card img,
.view-placeholder {
  display: grid;
  width: 100%;
  height: 130px;
  object-fit: contain;
  place-items: center;
  background: var(--app-viewport-bg);
  border-radius: var(--app-control-radius-sm);
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
}

.view-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.view-upload {
  color: var(--primary-color);
  font-size: var(--app-font-xs);
  cursor: pointer;
}

.view-upload input {
  position: absolute;
  width: var(--app-hairline);
  height: var(--app-hairline);
  opacity: 0;
  clip: rect(0, 0, 0, 0);
}

.view-upload:focus-within {
  outline: var(--app-focus-ring-width) solid var(--primary-color);
}

.view-card small {
  overflow: hidden;
  color: var(--app-text-secondary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.task-result {
  margin-top: var(--app-space-lg);
}

@media (max-width: 620px) {
  .view-grid {
    grid-template-columns: 1fr;
  }
}
</style>
