<script setup lang="ts">
import {
  Aim,
  ArrowDown,
  CopyDocument,
  Download,
  Grid,
  Picture,
  Plus,
  RefreshRight,
  Share,
  Upload,
} from '@element-plus/icons-vue'
import { ref } from 'vue'
import { PRIMITIVE_LABELS, PRIMITIVE_TYPES } from '@3d-studio/shared'
import type { PrimitiveType } from '@3d-studio/shared'
import type { TransformMode } from '@/types'

const props = defineProps<{
  showGrid: boolean
  showAxes: boolean
  disabled: boolean
  hasSelection: boolean
  canDuplicate: boolean
  canFocusSelection: boolean
  projectSaved: boolean
  projectName: string
  isImporting: boolean
  isExporting: boolean
  transformMode: TransformMode
}>()

const TRANSFORM_MODES: readonly { value: TransformMode; label: string; shortcut: string }[] = [
  { value: 'translate', label: '移动', shortcut: 'G' },
  { value: 'rotate', label: '旋转', shortcut: 'R' },
  { value: 'scale', label: '缩放', shortcut: 'S' },
]
const primitiveTypesByCommand = new Map<string, PrimitiveType>(
  PRIMITIVE_TYPES.map((type) => [type, type]),
)

const emit = defineEmits<{
  add: [type: PrimitiveType]
  duplicate: []
  'toggle-grid': []
  'toggle-axes': []
  'reset-view': []
  'focus-selection': []
  'transform-mode': [mode: TransformMode]
  'import-file': [file: File]
  'select-import-project': []
  export: [scope: 'scene' | 'selected']
  'generate-views': []
}>()

const fileInput = ref<HTMLInputElement | null>(null)

function requestImport(): void {
  if (!props.projectSaved) {
    emit('select-import-project')
    return
  }
  fileInput.value?.click()
}

function handleFileChange(event: Event): void {
  const input = event.target
  if (!(input instanceof HTMLInputElement)) {
    return
  }
  const file = input.files?.[0]
  if (file) {
    emit('import-file', file)
  }
  input.value = ''
}

function handleAddCommand(command: string | number | object): void {
  if (typeof command !== 'string') {
    return
  }
  const type = primitiveTypesByCommand.get(command)
  if (type) {
    emit('add', type)
  }
}
</script>

<template>
  <div class="toolbar" role="toolbar" aria-label="建模工具栏">
    <div class="toolbar__group">
      <el-dropdown trigger="click" :disabled="disabled" @command="handleAddCommand">
        <el-button :icon="Plus" :disabled="disabled" size="small">
          添加模型
          <el-icon class="el-icon--right"><ArrowDown /></el-icon>
        </el-button>
        <template #dropdown>
          <el-dropdown-menu>
            <el-dropdown-item v-for="type in PRIMITIVE_TYPES" :key="type" :command="type">
              {{ PRIMITIVE_LABELS[type] }}
            </el-dropdown-item>
          </el-dropdown-menu>
        </template>
      </el-dropdown>
      <el-button
        :icon="CopyDocument"
        :disabled="!canDuplicate"
        size="small"
        plain
        title="复制选中对象（Ctrl/⌘ + D）"
        @click="emit('duplicate')"
      >
        复制
      </el-button>
    </div>

    <el-divider direction="vertical" class="toolbar__divider" />

    <div class="toolbar__group">
      <el-button
        :icon="Upload"
        size="small"
        :loading="isImporting"
        :disabled="isImporting"
        :title="
          projectSaved
            ? `导入到当前项目「${projectName}」；仅支持最大 20 MB 的 GLB`
            : '请先选择或新建并保存目标项目'
        "
        @click="requestImport"
      >
        导入 GLB
      </el-button>
      <el-button
        :icon="Picture"
        size="small"
        :disabled="!projectSaved"
        title="上传正视图、侧视图和俯视图"
        @click="emit('generate-views')"
      >
        从三视图生成
      </el-button>
      <input
        ref="fileInput"
        class="toolbar__file-input"
        type="file"
        accept=".glb,model/gltf-binary"
        aria-label="选择 GLB 文件"
        @change="handleFileChange"
      />
      <el-button
        :icon="Download"
        size="small"
        plain
        :loading="isExporting"
        :disabled="!hasSelection || isExporting"
        @click="emit('export', 'selected')"
      >
        导出所选 GLB
      </el-button>
      <el-button
        :icon="Download"
        size="small"
        plain
        :loading="isExporting"
        :disabled="isExporting"
        @click="emit('export', 'scene')"
      >
        导出场景 GLB
      </el-button>
    </div>

    <el-divider direction="vertical" class="toolbar__divider" />

    <div class="toolbar__group">
      <span class="toolbar__group-label">变换</span>
      <el-button-group>
        <el-button
          v-for="mode in TRANSFORM_MODES"
          :key="mode.value"
          size="small"
          :type="transformMode === mode.value ? 'primary' : 'default'"
          :aria-pressed="transformMode === mode.value"
          :disabled="!hasSelection"
          @click="emit('transform-mode', mode.value)"
        >
          {{ mode.label }}
          <span class="toolbar__shortcut">{{ mode.shortcut }}</span>
        </el-button>
      </el-button-group>
    </div>

    <el-divider direction="vertical" class="toolbar__divider" />

    <div class="toolbar__group">
      <span class="toolbar__group-label">视图辅助</span>
      <el-button
        :icon="Grid"
        size="small"
        :type="showGrid ? 'primary' : 'default'"
        :aria-pressed="showGrid"
        plain
        @click="emit('toggle-grid')"
      >
        网格
      </el-button>
      <el-button
        :icon="Share"
        size="small"
        :type="showAxes ? 'primary' : 'default'"
        :aria-pressed="showAxes"
        plain
        @click="emit('toggle-axes')"
      >
        坐标轴
      </el-button>
      <el-button :icon="RefreshRight" size="small" plain @click="emit('reset-view')">
        重置视角
      </el-button>
      <el-button
        :icon="Aim"
        size="small"
        plain
        :disabled="!canFocusSelection"
        @click="emit('focus-selection')"
      >
        聚焦选中
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
  padding: 10px 14px;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 14px;
  box-shadow: var(--app-panel-shadow);
}

.toolbar__group {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.toolbar__group-label {
  color: var(--app-text-secondary);
  font-size: 12px;
  font-weight: 600;
  margin-right: 2px;
}

.toolbar__shortcut {
  margin-left: 4px;
  font-size: 12px;
  opacity: 0.65;
  font-variant-numeric: tabular-nums;
}

.toolbar__divider {
  height: 20px;
  margin: 0;
}

.toolbar__file-input {
  display: none;
}
</style>
