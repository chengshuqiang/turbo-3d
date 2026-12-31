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
  selectedGroupIds: string[]
  canAddGroup: boolean
  canGroupSelection: boolean
}>()

const emit = defineEmits<{
  'select-nodes': [nodes: SceneNodeRef[]]
  rename: [id: string, name: string]
  'toggle-visible': [id: string]
  remove: [id: string]
  'rename-group': [id: string, name: string]
  'toggle-group-visible': [id: string]
  ungroup: [id: string]
  'delete-group': [id: string]
  'add-group': []
  'group-selection': []
  'move-nodes': [nodes: SceneNodeRef[], parentGroupId: string | null]
}>()

/** 当前选择集（对象 + 组）：拖拽时整批移动，Ctrl/Shift 多选都基于它。 */
const selectedNodes = computed<SceneNodeRef[]>(() => [
  ...props.selectedObjectIds.map((id) => ({ kind: 'object' as const, id })),
  ...props.selectedGroupIds.map((id) => ({ kind: 'group' as const, id })),
])

const {
  rows,
  draggingNodes,
  dropTargetGroupId,
  isCollapsed,
  toggleCollapsed,
  revealGroup,
  resolveSelection,
  beginDrag,
  endDrag,
  setDropTarget,
  canDropInto,
} = useSceneHierarchy({
  groups: () => props.groups,
  objects: () => props.objects,
  selectedNodes: () => selectedNodes.value,
})

const isEmpty = computed(() => rows.value.length === 0)

function isObjectSelected(objectId: string): boolean {
  return props.selectedObjectIds.includes(objectId)
}

function isGroupSelected(groupId: string): boolean {
  return props.selectedGroupIds.includes(groupId)
}

function activateNode(node: SceneNodeRef, event: MouseEvent): void {
  emit('select-nodes', resolveSelection(node, event))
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
  const nodes = [...draggingNodes.value]
  const allowed = canDropInto(parentGroupId)
  endDrag()
  if (nodes.length === 0 || !allowed) {
    return
  }
  if (parentGroupId !== null) {
    revealGroup(parentGroupId)
  }
  emit('move-nodes', nodes, parentGroupId)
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

    <p class="panel__hint">
      拖动条目可移入组，拖到空白处移出组；Ctrl/⌘ 多选、Shift 连选后可整批拖动。
    </p>

    <el-scrollbar class="panel__body">
      <ul v-if="!isEmpty" class="object-list" @dragover.prevent @drop.prevent="finishDrop(null)">
        <template
          v-for="row in rows"
          :key="row.kind === 'group' ? `group-${row.group.id}` : `object-${row.object.id}`"
        >
          <SceneGroupRow
            v-if="row.kind === 'group'"
            :group="row.group"
            :selected="isGroupSelected(row.group.id)"
            :collapsed="isCollapsed(row.group.id)"
            :depth="row.depth"
            :object-count="row.objectCount"
            :child-group-count="row.childGroupCount"
            :drop-active="dropTargetGroupId === row.group.id"
            @activate="activateNode({ kind: 'group', id: row.group.id }, $event)"
            @toggle-collapsed="toggleCollapsed"
            @rename="(id, name) => emit('rename-group', id, name)"
            @toggle-visible="emit('toggle-group-visible', $event)"
            @ungroup="emit('ungroup', $event)"
            @delete-group="emit('delete-group', $event)"
            @dragstart="(event: DragEvent) => startDrag(event, { kind: 'group', id: row.group.id })"
            @dragend="endDrag"
            @dragover="setDropTarget(row.group.id)"
            @dragleave="handleGroupDragLeave($event, row.group.id)"
            @drop="finishDrop(row.group.id)"
          />
          <SceneObjectRow
            v-else
            :object="row.object"
            :selected="isObjectSelected(row.object.id)"
            :depth="row.depth"
            @activate="activateNode({ kind: 'object', id: row.object.id }, $event)"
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
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-panel-radius);
  box-shadow: var(--app-panel-shadow);
  overflow: hidden;
}

.panel__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--app-panel-header-padding);
  border-bottom: var(--app-hairline) solid var(--app-border);
}

.panel__heading {
  display: grid;
  gap: var(--app-space-2);
}

.panel__title {
  margin: 0;
  font-size: var(--app-font-md);
  font-weight: 600;
  color: var(--app-text-primary);
}

.panel__subtitle {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
}

.panel__actions {
  display: flex;
  gap: var(--app-space-xs);
  padding: var(--app-space-sm) var(--app-space-md) 0;
}

.panel__hint {
  margin: var(--app-space-xs) var(--app-space-md) 0;
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  line-height: 1.5;
}

.panel__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: var(--app-space-sm);
}

.object-list {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-2xs);
  min-height: 100%;
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
