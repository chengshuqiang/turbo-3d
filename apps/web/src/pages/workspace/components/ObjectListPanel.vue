<script setup lang="ts">
import { computed } from 'vue'
import type { SceneGroup, SceneObject } from '@3d-studio/shared'
import SceneGroupRow from '@/pages/workspace/components/SceneGroupRow.vue'
import SceneObjectRow from '@/pages/workspace/components/SceneObjectRow.vue'
import { useSceneHierarchy } from '@/pages/workspace/hooks/use-scene-hierarchy'
import { EMPTY_STATE_IMAGE_SIZE } from '@/pages/workspace/constant'
import type { SceneNodeRef } from '@/types'

const props = defineProps<{
  objects: SceneObject[]
  groups: SceneGroup[]
  selectedObjectIds: string[]
  selectedGroupId: string | null
  canAddGroup: boolean
  canGroupSelection: boolean
}>()

const emit = defineEmits<{
  select: [id: string]
  'toggle-select': [id: string]
  'range-select': [id: string]
  rename: [id: string, name: string]
  'toggle-visible': [id: string]
  remove: [id: string]
  'select-group': [id: string]
  'rename-group': [id: string, name: string]
  'toggle-group-visible': [id: string]
  ungroup: [id: string]
  'add-group': []
  'group-selection': []
  'move-node': [node: SceneNodeRef, parentGroupId: string | null]
}>()

const {
  rows,
  dragging,
  dropTargetGroupId,
  isCollapsed,
  toggleCollapsed,
  revealGroup,
  beginDrag,
  endDrag,
  setDropTarget,
  canDropInto,
} = useSceneHierarchy({
  groups: () => props.groups,
  objects: () => props.objects,
})

const isEmpty = computed(() => rows.value.length === 0)

function isSelected(objectId: string): boolean {
  return props.selectedObjectIds.includes(objectId)
}

function startDrag(event: DragEvent, node: SceneNodeRef): void {
  event.dataTransfer?.setData('text/plain', `${node.kind}:${node.id}`)
  if (event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
  }
  beginDrag(node)
}

function handleGroupDragLeave(event: DragEvent, groupId: string): void {
  const container = event.currentTarget
  const next = event.relatedTarget
  // 在同一个组行内部移动时不算离开，避免高亮闪烁。
  if (container instanceof Node && next instanceof Node && container.contains(next)) {
    return
  }
  if (dropTargetGroupId.value === groupId) {
    setDropTarget(null)
  }
}

/** 放下时先判定合法性再清空拖拽态，避免清空后拿不到来源节点。 */
function finishDrop(parentGroupId: string | null): void {
  const node = dragging.value
  const allowed = canDropInto(parentGroupId)
  endDrag()
  if (!node || !allowed) {
    return
  }
  if (parentGroupId !== null) {
    revealGroup(parentGroupId)
  }
  emit('move-node', node, parentGroupId)
}
</script>

<template>
  <section class="panel" aria-label="场景层级">
    <header class="panel__header">
      <div class="panel__heading">
        <h2 class="panel__title">场景层级</h2>
        <p class="panel__subtitle">组、对象与可见性</p>
      </div>
      <el-tag size="small" type="info" effect="plain" round>{{ objects.length }}</el-tag>
    </header>

    <div class="panel__actions">
      <el-button
        size="small"
        plain
        :disabled="!canAddGroup"
        title="新建一个空组，可先建组再放入对象"
        @click="emit('add-group')"
      >
        新建组
      </el-button>
      <el-button
        size="small"
        plain
        :disabled="!canGroupSelection"
        title="把选中对象合入一个新组（Ctrl/⌘ + G）"
        @click="emit('group-selection')"
      >
        合入组
      </el-button>
    </div>

    <p class="panel__hint">拖动条目可移入组，拖到空白处移出组；组可以嵌套组。</p>

    <el-scrollbar class="panel__body">
      <ul v-if="!isEmpty" class="object-list" @dragover.prevent @drop.prevent="finishDrop(null)">
        <template
          v-for="row in rows"
          :key="row.kind === 'group' ? `group-${row.group.id}` : `object-${row.object.id}`"
        >
          <SceneGroupRow
            v-if="row.kind === 'group'"
            :group="row.group"
            :selected="row.group.id === selectedGroupId"
            :collapsed="isCollapsed(row.group.id)"
            :depth="row.depth"
            :object-count="row.objectCount"
            :child-group-count="row.childGroupCount"
            :drop-active="dropTargetGroupId === row.group.id"
            @select="emit('select-group', $event)"
            @toggle-collapsed="toggleCollapsed"
            @rename="(id, name) => emit('rename-group', id, name)"
            @toggle-visible="emit('toggle-group-visible', $event)"
            @ungroup="emit('ungroup', $event)"
            @dragstart="(event: DragEvent) => startDrag(event, { kind: 'group', id: row.group.id })"
            @dragend="endDrag"
            @dragover="setDropTarget(row.group.id)"
            @dragleave="handleGroupDragLeave($event, row.group.id)"
            @drop="finishDrop(row.group.id)"
          />
          <SceneObjectRow
            v-else
            :object="row.object"
            :selected="isSelected(row.object.id)"
            :depth="row.depth"
            @select="emit('select', $event)"
            @toggle-select="emit('toggle-select', $event)"
            @range-select="emit('range-select', $event)"
            @rename="(id, name) => emit('rename', id, name)"
            @toggle-visible="emit('toggle-visible', $event)"
            @remove="emit('remove', $event)"
            @dragstart="
              (event: DragEvent) => startDrag(event, { kind: 'object', id: row.object.id })
            "
            @dragend="endDrag"
            @drop="endDrag"
          />
        </template>
      </ul>

      <el-empty
        v-else
        description="暂无对象，先从工具栏添加几何体或新建组"
        :image-size="EMPTY_STATE_IMAGE_SIZE"
      />
    </el-scrollbar>
  </section>
</template>

<style scoped>
.panel {
  display: flex;
  flex-direction: column;
  min-height: 0;
  height: 100%;
  background: var(--app-surface);
  border: 1px solid var(--app-border);
  border-radius: 14px;
  box-shadow: var(--app-panel-shadow);
  overflow: hidden;
}

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 13px 15px;
  border-bottom: 1px solid var(--app-border);
}

.panel__heading {
  display: grid;
  gap: 2px;
}

.panel__title {
  margin: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--app-text-primary);
}

.panel__subtitle {
  color: var(--app-text-secondary);
  font-size: 11px;
}

.panel__actions {
  display: flex;
  gap: 8px;
  padding: 10px 12px 0;
}

.panel__hint {
  margin: 8px 12px 0;
  color: var(--app-text-secondary);
  font-size: 11px;
  line-height: 1.5;
}

.panel__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 10px;
}

.object-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-height: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
