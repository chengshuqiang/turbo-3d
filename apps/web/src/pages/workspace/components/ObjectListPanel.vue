<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { Delete, Hide, View } from '@element-plus/icons-vue'
import { PRIMITIVE_LABELS } from '@3d-studio/shared'
import type { SceneObject } from '@3d-studio/shared'

defineProps<{
  objects: SceneObject[]
  selectedId: string | null
}>()

const emit = defineEmits<{
  select: [id: string]
  rename: [id: string, name: string]
  'toggle-visible': [id: string]
  remove: [id: string]
}>()

const editingId = ref<string | null>(null)
const draftName = ref('')
const nameInputRef = ref<{ focus: () => void } | null>(null)

/**
 * v-for 中不能使用字符串 ref（Vue 会收集为数组），这里用函数式 ref
 * 只保留当前正在编辑的输入框实例。
 */
function setNameInputRef(instance: unknown): void {
  nameInputRef.value = instance as { focus: () => void } | null
}

async function startRename(object: SceneObject): Promise<void> {
  editingId.value = object.id
  draftName.value = object.name
  await nextTick()
  nameInputRef.value?.focus()
}

function commitRename(): void {
  if (!editingId.value) {
    return
  }
  const targetId = editingId.value
  editingId.value = null
  emit('rename', targetId, draftName.value)
}

function cancelRename(): void {
  editingId.value = null
}
</script>

<template>
  <section class="panel" aria-label="对象列表">
    <header class="panel__header">
      <div class="panel__heading">
        <h2 class="panel__title">场景层级</h2>
        <p class="panel__subtitle">对象与可见性</p>
      </div>
      <el-tag size="small" type="info" effect="plain" round>{{ objects.length }}</el-tag>
    </header>

    <el-scrollbar class="panel__body">
      <ul v-if="objects.length > 0" class="object-list">
        <li
          v-for="object in objects"
          :key="object.id"
          class="object-item"
          :class="{ 'is-selected': object.id === selectedId, 'is-hidden': !object.visible }"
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
              maxlength="60"
              @keydown.enter.prevent="commitRename"
              @keydown.esc.prevent="cancelRename"
              @blur="commitRename"
            />
            <button
              v-else
              type="button"
              class="object-item__select"
              :aria-pressed="object.id === selectedId"
              title="单击选中，双击重命名"
              @click="emit('select', object.id)"
              @dblclick="startRename(object)"
            >
              <span class="object-item__name">{{ object.name }}</span>
              <span
                class="object-item__color"
                :style="{ backgroundColor: object.color }"
                :aria-label="`颜色 ${object.color}`"
              />
              <span class="object-item__type">{{
                object.type === 'importedMesh' ? '导入模型' : PRIMITIVE_LABELS[object.type]
              }}</span>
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
      </ul>

      <el-empty v-else description="暂无对象，先从工具栏添加几何体" :image-size="72" />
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

.panel__body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 10px;
}

.object-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
}

.object-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 8px;
  border: 1px solid transparent;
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
  gap: 8px;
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
  outline: 2px solid var(--el-color-primary);
  outline-offset: 2px;
  border-radius: 4px;
}

.object-item__name {
  font-size: 13px;
  color: var(--app-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.object-item__color {
  width: 9px;
  height: 9px;
  border: 1px solid color-mix(in srgb, var(--text-color) 18%, transparent);
  border-radius: 50%;
  flex: 0 0 auto;
}

.object-item__type {
  flex: 0 0 auto;
  font-size: 12px;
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
  border-radius: 6px;
  background: transparent;
  color: var(--app-text-secondary);
  cursor: pointer;
}

.object-item__icon-button:hover {
  background: var(--app-surface-hover);
  color: var(--app-text-primary);
}

.object-item__icon-button:focus-visible {
  outline: 2px solid var(--el-color-primary);
  outline-offset: 1px;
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
