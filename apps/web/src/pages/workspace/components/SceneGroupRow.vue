<script setup lang="ts">
import {
  CaretBottom,
  CaretRight,
  Delete,
  Folder,
  FolderRemove,
  Hide,
  View,
} from '@element-plus/icons-vue'
import { GROUP_NAME_MAX_LENGTH } from '@3d-studio/shared'
import type { SceneGroup } from '@3d-studio/shared'
import { useObjectRename } from '@/pages/workspace/hooks/use-object-rename'
import { HIERARCHY_INDENT_PX } from '@/pages/workspace/constant'

defineProps<{
  group: SceneGroup
  selected: boolean
  collapsed: boolean
  depth: number
  objectCount: number
  childGroupCount: number
  dropActive: boolean
}>()

const emit = defineEmits<{
  activate: [event: MouseEvent]
  'toggle-collapsed': [id: string]
  rename: [id: string, name: string]
  'toggle-visible': [id: string]
  ungroup: [id: string]
  'delete-group': [id: string]
  dragstart: [event: DragEvent]
  dragend: []
  dragover: []
  dragleave: [event: DragEvent]
  drop: []
}>()

const { editingId, draftName, setNameInputRef, startRename, commitRename, cancelRename } =
  useObjectRename({ onRename: (id, name) => emit('rename', id, name) })
</script>

<template>
  <li
    class="group-item"
    :class="{
      'is-selected': selected,
      'is-hidden': !group.visible,
      'is-drop-target': dropActive,
    }"
    :style="{ marginLeft: `${depth * HIERARCHY_INDENT_PX}px` }"
    :draggable="editingId !== group.id"
    @dragstart="emit('dragstart', $event)"
    @dragend="emit('dragend')"
    @dragover.prevent="emit('dragover')"
    @dragleave="emit('dragleave', $event)"
    @drop.prevent.stop="emit('drop')"
  >
    <button
      type="button"
      class="group-item__icon-button"
      :aria-label="collapsed ? `展开 ${group.name}` : `折叠 ${group.name}`"
      :aria-expanded="!collapsed"
      :title="collapsed ? '展开组' : '折叠组'"
      @click="emit('toggle-collapsed', group.id)"
    >
      <el-icon><CaretRight v-if="collapsed" /><CaretBottom v-else /></el-icon>
    </button>

    <button
      type="button"
      class="group-item__icon-button"
      :aria-label="group.visible ? `隐藏 ${group.name}` : `显示 ${group.name}`"
      :aria-pressed="group.visible"
      :title="group.visible ? '隐藏组' : '显示组'"
      @click="emit('toggle-visible', group.id)"
    >
      <el-icon><View v-if="group.visible" /><Hide v-else /></el-icon>
    </button>

    <div class="group-item__main">
      <el-input
        v-if="editingId === group.id"
        :ref="setNameInputRef"
        v-model="draftName"
        size="small"
        :maxlength="GROUP_NAME_MAX_LENGTH"
        @keydown.enter.prevent="commitRename"
        @keydown.esc.prevent="cancelRename"
        @blur="commitRename"
      />
      <button
        v-else
        type="button"
        class="group-item__select"
        :aria-pressed="selected"
        title="单击选中组，Ctrl/⌘ 多选，Shift 连选，双击重命名，Delete 删除，拖动可移入其他组"
        @click="emit('activate', $event)"
        @dblclick="startRename(group)"
        @keydown.delete.prevent="emit('delete-group', group.id)"
      >
        <el-icon class="group-item__icon"><Folder /></el-icon>
        <span class="group-item__name">{{ group.name }}</span>
        <span class="group-item__count">
          {{ objectCount }} 个对象<template v-if="childGroupCount > 0">
            · {{ childGroupCount }} 个子组</template
          >
        </span>
      </button>
    </div>

    <button
      type="button"
      class="group-item__icon-button"
      :aria-label="`解散 ${group.name}`"
      title="解散组（成员对象保留在场景中）"
      @click="emit('ungroup', group.id)"
    >
      <el-icon><FolderRemove /></el-icon>
    </button>

    <button
      type="button"
      class="group-item__icon-button group-item__icon-button--danger"
      :aria-label="`删除 ${group.name} 及其内容`"
      title="删除组及组内模型与子组（需确认）"
      @click="emit('delete-group', group.id)"
    >
      <el-icon><Delete /></el-icon>
    </button>
  </li>
</template>

<style scoped>
.group-item {
  display: flex;
  align-items: center;
  gap: var(--app-space-6);
  padding: var(--app-space-6) var(--app-space-xs);
  border-radius: var(--app-control-radius);
  border: var(--app-hairline) solid transparent;
  background: var(--app-surface-hover);
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;
}

.group-item.is-selected {
  background: var(--app-primary-soft);
  border-color: var(--el-color-primary-light-5);
}

.group-item.is-drop-target {
  background: var(--app-primary-soft);
  border-color: var(--el-color-primary);
  border-style: dashed;
}

.group-item.is-hidden .group-item__name {
  color: var(--app-text-secondary);
  text-decoration: line-through;
}

.group-item__main {
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
}

.group-item__select {
  display: flex;
  align-items: center;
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

.group-item__select:focus-visible {
  outline: var(--app-focus-ring-width) solid var(--el-color-primary);
  outline-offset: var(--app-focus-ring-offset);
  border-radius: var(--app-radius-xs);
}

.group-item__icon {
  flex: 0 0 auto;
  color: var(--app-text-secondary);
}

.group-item__name {
  overflow: hidden;
  font-size: var(--app-font-sm);
  font-weight: 600;
  color: var(--app-text-primary);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.group-item__count {
  flex: 0 0 auto;
  margin-left: auto;
  font-size: var(--app-font-xs);
  color: var(--app-text-secondary);
}

.group-item__icon-button {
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

.group-item__icon-button:hover {
  background: var(--app-surface);
  color: var(--app-text-primary);
}

.group-item__icon-button:focus-visible {
  outline: var(--app-focus-ring-width) solid var(--el-color-primary);
  outline-offset: var(--app-hairline);
}

.group-item__icon-button--danger:hover {
  color: var(--el-color-danger);
}

@media (prefers-reduced-motion: reduce) {
  .group-item {
    transition: none;
  }
}
</style>
