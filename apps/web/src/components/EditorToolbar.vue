<script setup lang="ts">
import { Aim, ArrowDown, Grid, Plus, Share } from '@element-plus/icons-vue'
import { PRIMITIVE_LABELS, PRIMITIVE_TYPES } from '@3d-studio/shared'
import type { PrimitiveType } from '@3d-studio/shared'
import type { TransformMode } from '@/types'

defineProps<{
  showGrid: boolean
  showAxes: boolean
  disabled: boolean
  hasSelection: boolean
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
  'toggle-grid': []
  'toggle-axes': []
  'reset-view': []
  'transform-mode': [mode: TransformMode]
}>()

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
      <el-button :icon="Aim" size="small" plain @click="emit('reset-view')">重置视角</el-button>
    </div>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  padding: 10px 12px;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: var(--app-panel-radius);
  box-shadow: var(--app-panel-shadow);
}

.toolbar__group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.toolbar__group-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--app-text-secondary);
  margin-right: 2px;
}

.toolbar__shortcut {
  margin-left: 4px;
  font-size: 12px;
  opacity: 0.65;
}

.toolbar__divider {
  height: 20px;
  margin: 0;
}
</style>
