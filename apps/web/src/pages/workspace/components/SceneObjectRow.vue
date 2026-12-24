<script setup lang="ts">
import { Delete, Hide, View } from '@element-plus/icons-vue'
import { OBJECT_NAME_MAX_LENGTH } from '@3d-studio/shared'
import type { SceneObject } from '@3d-studio/shared'
import { useObjectRename } from '@/pages/workspace/hooks/use-object-rename'
import { HIERARCHY_INDENT_PX } from '@/pages/workspace/constant'
import { getObjectTypeLabel } from '@/utils/object-label'

defineProps<{
  object: SceneObject
  selected: boolean
  depth: number
}>()

const emit = defineEmits<{
  activate: [event: MouseEvent]
  rename: [id: string, name: string]
  'toggle-visible': [id: string]
  remove: [id: string]
  dragstart: [event: DragEvent]
  dragend: []
  drop: []
}>()

const { editingId, draftName, setNameInputRef, startRename, commitRename, cancelRename } =
  useObjectRename({ onRename: (id, name) => emit('rename', id, name) })
</script>

<template>
  <li
    class="object-item"
    :class="{
      'is-selected': selected,
      'is-hidden': !object.visible,
    }"
    :style="{ marginLeft: `${depth * HIERARCHY_INDENT_PX}px` }"
    :draggable="editingId !== object.id"
    @dragstart="emit('dragstart', $event)"
    @dragend="emit('dragend')"
    @dragover.prevent
    @drop.prevent.stop="emit('drop')"
  >
    <button
      type="button"
      class="object-item__icon-button"
      :aria-label="object.visible ? `隐藏 ${object.name}` : `显示 ${object.name}`"
      :aria-pressed="object.visible"
      :title="object.visible ? '隐藏' : '显示'"
      @click="emit('toggle-visible', object.id)"
    >
      <el-icon><View v-if="object.visible" /><Hide v-else /></el-icon>
    </button>

    <div class="object-item__main">
      <el-input
        v-if="editingId === object.id"
        :ref="setNameInputRef"
        v-model="draftName"
        size="small"
        :maxlength="OBJECT_NAME_MAX_LENGTH"
        @keydown.enter.prevent="commitRename"
        @keydown.esc.prevent="cancelRename"
        @blur="commitRename"
      />
      <button
        v-else
        type="button"
        class="object-item__select"
        :aria-pressed="selected"
        title="单击选中，Ctrl/⌘ 多选，Shift 连选，双击重命名，Delete 删除，拖动可移入组"
        @click="emit('activate', $event)"
        @dblclick="startRename(object)"
        @keydown.delete.prevent="emit('remove', object.id)"
      >
        <span class="object-item__name">{{ object.name }}</span>
        <span
          class="object-item__color"
          role="img"
          :style="{ backgroundColor: object.color }"
          :aria-label="`颜色 ${object.color}`"
        />
        <span class="object-item__type">{{ getObjectTypeLabel(object) }}</span>
      </button>
    </div>

    <button
      type="button"
      class="object-item__icon-button object-item__icon-button--danger"
      :aria-label="`删除 ${object.name}`"
      title="删除"
      @click="emit('remove', object.id)"
    >
      <el-icon><Delete /></el-icon>
    </button>
  </li>
</template>

<style scoped>
.object-item {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
  padding: var(--app-space-6) var(--app-space-xs);
  border-radius: var(--app-control-radius);
  border: var(--app-hairline) solid transparent;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.object-item:hover {
  background: var(--app-surface-hover);
}

.object-item.is-selected {
  background: var(--app-primary-soft);
  border-color: var(--el-color-primary-light-5);
}

.object-item.is-hidden .object-item__name {
  color: var(--app-text-secondary);
  text-decoration: line-through;
}

.object-item__main {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
}

.object-item__select {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--app-space-xs);
  width: 100%;
  min-width: 0;
  padding: 0;
  border: none;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.object-item__select:focus-visible {
  outline: var(--app-focus-ring-width) solid var(--el-color-primary);
  outline-offset: var(--app-focus-ring-offset);
  border-radius: var(--app-radius-xs);
}

.object-item__name {
  overflow: hidden;
  font-size: var(--app-font-sm);
  color: var(--app-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.object-item__color {
  flex: 0 0 auto;
  width: 9px;
  height: 9px;
  border: var(--app-hairline) solid color-mix(in srgb, var(--text-color) 18%, transparent);
  border-radius: 50%;
}

.object-item__type {
  flex: 0 0 auto;
  font-size: var(--app-font-xs);
  color: var(--app-text-secondary);
}

.object-item__icon-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  border-radius: var(--app-control-radius-sm);
  background: transparent;
  color: var(--app-text-secondary);
  cursor: pointer;
}

.object-item__icon-button:hover {
  background: var(--app-surface-hover);
  color: var(--app-text-primary);
}

.object-item__icon-button:focus-visible {
  outline: var(--app-focus-ring-width) solid var(--el-color-primary);
  outline-offset: var(--app-hairline);
}

.object-item__icon-button--danger:hover {
  color: var(--el-color-danger);
}

@media (prefers-reduced-motion: reduce) {
  .object-item {
    transition: none;
  }
}
</style>
