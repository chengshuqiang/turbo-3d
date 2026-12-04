<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { storeToRefs } from 'pinia'
import { Loading } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type {
  GeometryParameterKey,
  PrimitiveType,
  ProjectSummary,
  Transform,
} from '@3d-studio/shared'
import AuthView from './components/AuthView.vue'
import AppHeader from './components/AppHeader.vue'
import EditorToolbar from './components/EditorToolbar.vue'
import ObjectListPanel from './components/ObjectListPanel.vue'
import PropertiesPanel from './components/PropertiesPanel.vue'
import ParentSceneViewport from './components/SceneViewport.vue'
import ProjectLibraryDrawer from './components/ProjectLibraryDrawer.vue'
import { useProjectStore } from './stores/use-project-store'
import { useAuthStore } from './stores/use-auth-store'
import { useProjectLibrary } from './composables/use-project-library'
import { useUnsavedChangesGuard } from './composables/use-unsaved-changes-guard'
import { MESSAGE_DISMISS_MS, MESSAGE_OBJECT_LIMIT_REACHED } from './constant'
import type { AxisKey, SceneViewportExposed, TransformGroup, TransformMode } from './types'

const store = useProjectStore()
const authStore = useAuthStore()
const { status: authStatus } = storeToRefs(authStore)
const { projectName, objects, selectedId, selectedObject, isDirty, canAddObject, lastSavedAt } =
  storeToRefs(store)

const viewportRef = ref<SceneViewportExposed | null>(null)
const showGrid = ref(true)
const showAxes = ref(true)
const transformMode = ref<TransformMode>('translate')
const isLibraryOpen = ref(false)

onMounted(() => {
  void authStore.restoreSession()
  window.addEventListener('keydown', handleTransformShortcut)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleTransformShortcut)
})

function handleTransformShortcut(event: KeyboardEvent): void {
  if (
    authStore.status !== 'authenticated' ||
    !store.selectedId ||
    !store.selectedObject?.visible ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey
  ) {
    return
  }
  const target = event.target
  if (
    target instanceof HTMLElement &&
    target.closest('input, textarea, select, [contenteditable="true"]')
  ) {
    return
  }
  const modes: Record<string, TransformMode> = {
    g: 'translate',
    r: 'rotate',
    s: 'scale',
  }
  const mode = modes[event.key.toLowerCase()]
  if (mode) {
    event.preventDefault()
    transformMode.value = mode
  }
}

const {
  projects,
  total,
  page,
  pageSize,
  isLoadingList,
  isSaving,
  isOpening,
  deletingId,
  listError,
  refresh: refreshProjects,
  changePage,
  save: saveProject,
  open: openProject,
  remove: removeProject,
} = useProjectLibrary({
  buildSnapshot: () => ({
    name: store.projectName,
    description: store.projectDescription,
    objects: store.objects,
    camera: viewportRef.value?.getCameraState() ?? store.camera,
  }),
  getCurrentProjectId: () => store.projectId,
  onSaved: (project) => store.markSaved(project),
  onLoaded: (project) => {
    store.loadProject(project)
    viewportRef.value?.applyCameraState(project.camera)
  },
  onRemoved: (projectId) => {
    if (store.projectId === projectId) {
      store.detachProject()
    }
  },
})

function notifyWarning(message: string): void {
  ElMessage({ type: 'warning', message, duration: MESSAGE_DISMISS_MS })
}

// 未保存时拦截刷新/关闭，避免误丢作品
useUnsavedChangesGuard(isDirty)

function handleAddObject(type: PrimitiveType): void {
  const created = store.addObject(type)
  if (!created) {
    notifyWarning(MESSAGE_OBJECT_LIMIT_REACHED)
  }
}

function handleSelect(id: string | null): void {
  store.selectObject(id)
}

function handleRename(id: string, name: string): void {
  store.renameObject(id, name)
}

function handleTransform(id: string, group: TransformGroup, axis: AxisKey, value: number): void {
  store.updateTransformAxis(id, group, axis, value)
}

function handleColor(id: string, color: string): void {
  store.setObjectColor(id, color)
}

function handleGeometryParameter(id: string, key: GeometryParameterKey, value: number): void {
  store.setGeometryParameter(id, key, value)
}

function handleGizmoTransform(id: string, transform: Transform): void {
  store.setObjectTransform(id, transform)
}

function handleVisibleChange(id: string, visible: boolean): void {
  store.setObjectVisible(id, visible)
}

function handleRemoveObject(id: string): void {
  store.removeObject(id)
}

function handleToggleGrid(): void {
  showGrid.value = !showGrid.value
}

function handleToggleAxes(): void {
  showAxes.value = !showAxes.value
}

function handleResetView(): void {
  viewportRef.value?.resetView()
  // 重置后把相机同步回状态层：回到默认视角时与基准一致，不会误标未保存。
  const state = viewportRef.value?.getCameraState()
  if (state) {
    store.setCameraState(state)
  }
}

async function handleSave(): Promise<void> {
  await saveProject()
}

async function handleLogout(): Promise<void> {
  if (!(await confirmDiscardChanges('退出登录'))) {
    return
  }
  await authStore.signOut()
  if (authStore.errorMessage) {
    ElMessage.error(authStore.errorMessage)
  }
}

/** 有未保存修改时先确认，避免新建/载入导致数据丢失。 */
async function confirmDiscardChanges(actionLabel: string): Promise<boolean> {
  if (!store.isDirty) {
    return true
  }
  try {
    await ElMessageBox.confirm(
      `当前场景有未保存的修改，${actionLabel}会丢失这些修改。是否继续？`,
      '未保存的修改',
      {
        type: 'warning',
        confirmButtonText: '继续',
        cancelButtonText: '取消',
      },
    )
    return true
  } catch {
    return false
  }
}

async function handleNewProject(): Promise<void> {
  if (!(await confirmDiscardChanges('新建场景'))) {
    return
  }
  store.resetScene()
  viewportRef.value?.applyCameraState(null)
}

async function handleOpenLibrary(): Promise<void> {
  isLibraryOpen.value = true
  await refreshProjects()
}

async function handleOpenProject(projectId: string): Promise<void> {
  if (!(await confirmDiscardChanges('载入其他项目'))) {
    return
  }
  const loaded = await openProject(projectId)
  if (loaded) {
    isLibraryOpen.value = false
  }
}

async function handleRemoveProject(project: ProjectSummary): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定删除场景「${project.name}」吗？该操作不可撤销。`, '删除项目', {
      type: 'warning',
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      confirmButtonClass: 'el-button--danger',
    })
  } catch {
    return
  }
  await removeProject(project.id)
}
</script>

<template>
  <main v-if="authStatus === 'initializing'" class="auth-startup" role="status" aria-live="polite">
    <el-icon class="auth-startup__spinner" aria-hidden="true"><Loading /></el-icon>
    <p>正在恢复登录状态…</p>
  </main>
  <AuthView v-else-if="authStatus === 'anonymous' || authStatus === 'error'" />
  <div v-else class="app-shell">
    <AppHeader
      :project-name="projectName"
      :is-dirty="isDirty"
      :is-saving="isSaving"
      :last-saved-at="lastSavedAt"
      :user-email="authStore.user?.email ?? ''"
      @update:project-name="(name) => store.setProjectName(name)"
      @save="handleSave"
      @new-project="handleNewProject"
      @open-library="handleOpenLibrary"
      @logout="handleLogout"
    />

    <div v-loading="isOpening" element-loading-text="正在载入项目…" class="app-body">
      <aside class="app-body__side">
        <ObjectListPanel
          :objects="objects"
          :selected-id="selectedId"
          @select="handleSelect"
          @rename="handleRename"
          @toggle-visible="(id) => store.toggleObjectVisible(id)"
          @remove="handleRemoveObject"
        />
      </aside>

      <main class="app-body__main">
        <EditorToolbar
          :show-grid="showGrid"
          :show-axes="showAxes"
          :disabled="!canAddObject"
          :has-selection="Boolean(selectedId)"
          :transform-mode="transformMode"
          @add="handleAddObject"
          @toggle-grid="handleToggleGrid"
          @toggle-axes="handleToggleAxes"
          @reset-view="handleResetView"
          @transform-mode="(mode) => (transformMode = mode)"
        />
        <ParentSceneViewport
          ref="viewportRef"
          :objects="objects"
          :selected-id="selectedId"
          :show-grid="showGrid"
          :show-axes="showAxes"
          :transform-mode="transformMode"
          @select="handleSelect"
          @camera-change="(state) => store.setCameraState(state)"
          @transform-change="handleGizmoTransform"
        />
      </main>

      <aside class="app-body__side app-body__side--right">
        <PropertiesPanel
          :object="selectedObject"
          @rename="handleRename"
          @transform="handleTransform"
          @color="handleColor"
          @geometry-parameter="handleGeometryParameter"
          @visible="handleVisibleChange"
          @remove="handleRemoveObject"
        />
      </aside>
    </div>

    <ProjectLibraryDrawer
      v-model="isLibraryOpen"
      :projects="projects"
      :total="total"
      :page="page"
      :page-size="pageSize"
      :loading="isLoadingList"
      :opening="isOpening"
      :deleting-id="deletingId"
      :error="listError"
      @refresh="refreshProjects"
      @change-page="changePage"
      @open="handleOpenProject"
      @remove="handleRemoveProject"
    />
  </div>
</template>

<style scoped>
.auth-startup {
  display: grid;
  min-height: 100%;
  place-content: center;
  justify-items: center;
  gap: 12px;
  color: var(--text-color-secondary);
}

.auth-startup__spinner {
  color: var(--primary-color);
  font-size: 26px;
}
</style>
