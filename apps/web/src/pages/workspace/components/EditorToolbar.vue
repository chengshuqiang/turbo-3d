<script setup lang="ts">
import {
  Aim,
  ArrowDown,
  CopyDocument,
  Download,
  Grid,
  Picture,
  Plus,
  RefreshLeft,
  RefreshRight,
  Share,
  Upload,
} from '@element-plus/icons-vue'
import { ref } from 'vue'
import {
  MAX_SCENE_ASSET_BYTES,
  PRESET_MODEL_GROUPS,
  PRIMITIVE_LABELS,
  PRIMITIVE_TYPES,
} from '@3d-studio/shared'
import type { PresetModelId, PrimitiveType } from '@3d-studio/shared'
import type { TransformMode } from '@/types'
import {
  GLB_FILE_ACCEPT,
  PRESET_COMMAND_PREFIX,
  TRANSFORM_MODE_OPTIONS,
} from '@/pages/workspace/constant'
import { useEditorToolbar } from '@/pages/workspace/hooks/use-editor-toolbar'

defineProps<{
  showGrid: boolean
  showAxes: boolean
  disabled: boolean
  hasSelection: boolean
  canDuplicate: boolean
  canUndo: boolean
  canFocusSelection: boolean
  projectSaved: boolean
  isImporting: boolean
  isExporting: boolean
  transformMode: TransformMode
}>()

const emit = defineEmits<{
  add: [type: PrimitiveType]
  'add-preset': [presetId: PresetModelId]
  duplicate: []
  undo: []
  'toggle-grid': []
  'toggle-axes': []
  'reset-view': []
  'focus-selection': []
  'transform-mode': [mode: TransformMode]
  'import-file': [file: File]
  export: [scope: 'scene' | 'selected']
  'generate-views': []
}>()

const { handleFileChange, handleAddCommand } = useEditorToolbar({
  onAdd: (type) => emit('add', type),
  onAddPreset: (presetId) => emit('add-preset', presetId),
  onImportFile: (file) => emit('import-file', file),
})

/** 文件选择框由组件持有，钩子只处理选中后的结果。 */
const fileInput = ref<HTMLInputElement | null>(null)

function requestImport(): void {
  fileInput.value?.click()
}
</script>

<template>
  <div class="toolbar" role="toolbar" aria-label="建模工具栏">
    <div class="toolbar__group">
      <el-button
        :icon="RefreshLeft"
        size="small"
        plain
        :disabled="!canUndo"
        title="撤销上一步场景修改（Ctrl/⌘ + Z）"
        @click="emit('undo')"
      >
        撤销
      </el-button>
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
            <template v-for="group in PRESET_MODEL_GROUPS" :key="group.category.id">
              <el-dropdown-item divided disabled>
                {{ group.category.label }}
              </el-dropdown-item>
              <el-dropdown-item
                v-for="preset in group.models"
                :key="preset.id"
                :command="`${PRESET_COMMAND_PREFIX}${preset.id}`"
              >
                {{ preset.label }}
              </el-dropdown-item>
            </template>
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
        :title="`选择 GLB 文件并自动创建项目，模型按网格拆分为可编辑对象；仅支持最大 ${MAX_SCENE_ASSET_BYTES / 1024 / 1024} MB`"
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
        :accept="GLB_FILE_ACCEPT"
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
          v-for="mode in TRANSFORM_MODE_OPTIONS"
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
  gap: var(--app-space-14);
  flex-wrap: wrap;
  padding: var(--app-space-sm) var(--app-space-14);
  background: var(--app-surface);
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-panel-radius);
  box-shadow: var(--app-panel-shadow);
}

.toolbar__group {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
  flex-wrap: wrap;
}

.toolbar__group-label {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  font-weight: 600;
  margin-right: var(--app-space-2);
}

.toolbar__shortcut {
  margin-left: var(--app-space-2xs);
  font-size: var(--app-font-xs);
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
