<script setup lang="ts">
import { Aim, Grid, Plus, Share } from '@element-plus/icons-vue'
import { PRIMITIVE_LABELS, PRIMITIVE_TYPES } from '@3d-studio/shared'
import type { PrimitiveType } from '@3d-studio/shared'

defineProps<{
  showGrid: boolean
  showAxes: boolean
  disabled: boolean
}>()

const emit = defineEmits<{
  add: [type: PrimitiveType]
  'toggle-grid': []
  'toggle-axes': []
  'reset-view': []
}>()
</script>

<template>
  <div class="toolbar" role="toolbar" aria-label="建模工具栏">
    <div class="toolbar__group">
      <span class="toolbar__group-label">添加几何体</span>
      <el-button
        v-for="type in PRIMITIVE_TYPES"
        :key="type"
        :icon="Plus"
        :disabled="disabled"
        plain
        size="small"
        @click="emit('add', type)"
      >
        {{ PRIMITIVE_LABELS[type] }}
      </el-button>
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
  padding: 8px 12px;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 10px;
}

.toolbar__group {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.toolbar__group-label {
  font-size: 12px;
  color: var(--app-text-secondary);
  margin-right: 2px;
}

.toolbar__divider {
  height: 20px;
  margin: 0;
}
</style>
