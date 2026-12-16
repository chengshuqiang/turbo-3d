<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import type {
  GeometryParameterKey,
  PrimitiveType,
  ProjectSummary,
  ProjectTemplateId,
  SceneObject,
  Transform,
} from '@3d-studio/shared'
import AppHeader from './components/AppHeader.vue'
import EditorToolbar from './components/EditorToolbar.vue'
import ObjectListPanel from './components/ObjectListPanel.vue'
import PropertiesPanel from './components/PropertiesPanel.vue'
import ParentSceneViewport from './components/SceneViewport.vue'
import ProjectLibraryDrawer from './components/ProjectLibraryDrawer.vue'
import ThreeViewGenerationDialog from './components/ThreeViewGenerationDialog.vue'
import { useProjectStore } from '../../stores/use-project-store'
import { useAuthStore } from '../../stores/use-auth-store'
import { useProjectLibrary } from './hooks/use-project-library'
import { useUnsavedChangesGuard } from '../../composables/use-unsaved-changes-guard'
import {
  EXPORT_URL_REVOKE_DELAY_MS,
  MESSAGE_DISMISS_MS,
  MESSAGE_OBJECT_LIMIT_REACHED,
} from '../../constant'
import {
  DEFAULT_OBJECT_COLOR,
  MAX_SCENE_ASSET_BYTES,
  OBJECT_NAME_MAX_LENGTH,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_TEMPLATES,
  createProjectTemplateScene,
} from '@3d-studio/shared'
import {
  createProject,
  deleteProject,
  updateProject,
  uploadProjectAsset,
} from '../../api/project-api'
import { describeError } from '../../api/errors'
import { createSceneObjectId } from '../../utils/id'
import { createImportedSceneObjects } from '../../utils/imported-mesh'
import { sanitizeName } from '../../utils/text'
import { createDefaultTransform } from '../../utils/transform'
import type {
  AxisKey,
  GlbInspection,
  SceneViewportExposed,
  TransformGroup,
  TransformMode,
} from '../../types'

const store = useProjectStore()
const authStore = useAuthStore()
const projectName = computed(() => store.projectName)
const objects = computed(() => store.objects)
const selectedId = computed(() => store.selectedId)
const selectedObject = computed(() => store.selectedObject)
const isDirty = computed(() => store.isDirty)
const canAddObject = computed(() => store.canAddObject)
const lastSavedAt = computed(() => store.lastSavedAt)

const viewportRef = ref<SceneViewportExposed | null>(null)
const showGrid = ref(true)
const showAxes = ref(true)
const transformMode = ref<TransformMode>('translate')
const isLibraryOpen = ref(false)
const isGenerationDialogOpen = ref(false)
const isImporting = ref(false)
const isExporting = ref(false)

onMounted(() => {
  window.addEventListener('keydown', handleTransformShortcut)
  // 进入工作区即请求一次项目列表：服务端会在用户没有任何项目时创建默认汽车项目。
  void refreshProjects()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleTransformShortcut)
})

function handleTransformShortcut(event: KeyboardEvent): void {
  if (authStore.status !== 'authenticated' || !store.selectedId || event.altKey) {
    return
  }
  const target = event.target
  if (
    target instanceof HTMLElement &&
    target.closest('input, textarea, select, [contenteditable="true"]')
  ) {
    return
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'd') {
    event.preventDefault()
    handleDuplicateObject()
    return
  }
  if (event.ctrlKey || event.metaKey || !store.selectedObject?.visible) {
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
  duplicatingId,
  listError,
  refresh: refreshProjects,
  changePage,
  save: saveProject,
  open: openProject,
  remove: removeProject,
  duplicate: duplicateProject,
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

function handleDuplicateObject(): void {
  if (!store.duplicateSelectedObject()) {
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

function handleFocusSelection(): void {
  if (!viewportRef.value?.focusSelected()) {
    return
  }
  const state = viewportRef.value.getCameraState()
  if (state) {
    store.setCameraState(state)
  }
}

/** 扫描不到网格时（例如只有线/点）退回整文件单对象，保持旧行为。 */
function createWholeFileObject(assetId: string, name: string): SceneObject {
  return {
    id: createSceneObjectId(),
    name,
    type: 'importedMesh',
    assetId,
    visible: true,
    color: DEFAULT_OBJECT_COLOR,
    transform: createDefaultTransform('box', 0),
  }
}

function notifyImportResult(
  inspection: GlbInspection,
  importedCount: number,
  projectNameValue: string,
): void {
  ElMessage.success(`已创建项目「${projectNameValue}」并导入 ${importedCount} 个模型对象`)
  if (inspection.meshes.length > importedCount) {
    ElMessage.warning(
      `模型包含 ${inspection.meshes.length} 个网格，超过单个场景的对象上限，仅导入前 ${importedCount} 个`,
    )
  }
  if (inspection.skippedSkinnedCount > 0) {
    ElMessage.warning(`已跳过 ${inspection.skippedSkinnedCount} 个蒙皮网格，拆分后会丢失骨骼姿态`)
  }
}

async function handleImportFile(file: File): Promise<void> {
  if (!file.name.toLowerCase().endsWith('.glb') || file.size > MAX_SCENE_ASSET_BYTES) {
    ElMessage.error(`仅支持不超过 ${MAX_SCENE_ASSET_BYTES / 1024 / 1024} MB 的 GLB 文件`)
    return
  }
  isImporting.value = true
  let createdProjectId: string | null = null
  try {
    const viewport = viewportRef.value
    if (!viewport) {
      throw new Error('3D 视口尚未就绪')
    }
    const inspection = await viewport.inspectGlb(await file.arrayBuffer())

    const rawName = file.name.replace(/\.glb$/i, '')
    const projectName = sanitizeName(rawName, PROJECT_NAME_MAX_LENGTH, '导入模型项目')
    const objectName = sanitizeName(rawName, OBJECT_NAME_MAX_LENGTH, '导入模型')
    const project = await createProject({
      name: projectName,
      description: '从 GLB 文件导入的模型项目。',
    })
    createdProjectId = project.id

    const asset = await uploadProjectAsset(project.id, file)
    const importedObjects =
      inspection.meshes.length > 0
        ? createImportedSceneObjects(inspection.meshes, asset.id, objectName)
        : [createWholeFileObject(asset.id, objectName)]
    const updated = await updateProject(project.id, { objects: importedObjects })

    store.loadProject(updated)
    store.selectObject(importedObjects[0]?.id ?? null)
    viewportRef.value?.applyCameraState(updated.camera)
    isLibraryOpen.value = false
    notifyImportResult(inspection, importedObjects.length, updated.name)
  } catch (error) {
    if (createdProjectId) {
      try {
        await deleteProject(createdProjectId)
      } catch {
        // 清理失败时保留错误提示，避免掩盖原始导入错误
      }
    }
    ElMessage.error(describeError(error))
  } finally {
    isImporting.value = false
  }
}

async function handleOpenGeneration(): Promise<void> {
  if (!store.projectId) {
    ElMessage.info('请先从项目库打开现有项目，或新建并保存项目，再上传三视图生成模型')
    await handleOpenLibrary()
    return
  }
  isGenerationDialogOpen.value = true
}

async function handleExport(scope: 'scene' | 'selected'): Promise<void> {
  isExporting.value = true
  try {
    const data = await viewportRef.value?.exportGlb(
      scope === 'selected' ? (store.selectedId ?? undefined) : undefined,
    )
    if (!data) {
      throw new Error('3D 视口尚未就绪')
    }
    const blob = new Blob([data], { type: 'model/gltf-binary' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = scope === 'scene' ? 'scene.glb' : 'model.glb'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), EXPORT_URL_REVOKE_DELAY_MS)
    ElMessage.success(scope === 'scene' ? '当前场景已导出为 GLB' : '所选模型已导出为 GLB')
  } catch (error) {
    ElMessage.error(describeError(error))
  } finally {
    isExporting.value = false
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

async function handleNewProject(templateId: ProjectTemplateId = 'blank'): Promise<void> {
  if (!(await confirmDiscardChanges('新建场景'))) {
    return
  }
  const template = PROJECT_TEMPLATES.find((item) => item.id === templateId)
  if (!template) {
    return
  }
  const scene = createProjectTemplateScene(template.id, createSceneObjectId)
  store.startDraftScene({
    name: template.projectName,
    description: template.projectDescription,
    objects: scene.objects,
    camera: scene.camera,
  })
  viewportRef.value?.applyCameraState(scene.camera)
  isLibraryOpen.value = false
  ElMessage.success(`已新建「${template.label}」场景，保存后加入项目库`)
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
  <div class="app-shell">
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
          :can-duplicate="Boolean(selectedId) && canAddObject"
          :can-focus-selection="Boolean(selectedObject?.visible)"
          :project-saved="Boolean(store.projectId)"
          :is-importing="isImporting"
          :is-exporting="isExporting"
          :transform-mode="transformMode"
          @add="handleAddObject"
          @duplicate="handleDuplicateObject"
          @toggle-grid="handleToggleGrid"
          @toggle-axes="handleToggleAxes"
          @reset-view="handleResetView"
          @focus-selection="handleFocusSelection"
          @import-file="handleImportFile"
          @export="handleExport"
          @generate-views="handleOpenGeneration"
          @transform-mode="(mode) => (transformMode = mode)"
        />
        <ParentSceneViewport
          ref="viewportRef"
          :objects="objects"
          :selected-id="selectedId"
          :selected-object="selectedObject"
          :show-grid="showGrid"
          :show-axes="showAxes"
          :transform-mode="transformMode"
          :project-id="store.projectId"
          @select="handleSelect"
          @camera-change="(state) => store.setCameraState(state)"
          @transform-change="handleGizmoTransform"
          @asset-error="
            (id, message) => {
              store.removeObject(id)
              ElMessage.error(message)
            }
          "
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
      :duplicating-id="duplicatingId"
      :error="listError"
      @refresh="refreshProjects"
      @change-page="changePage"
      @open="handleOpenProject"
      @duplicate="duplicateProject"
      @remove="handleRemoveProject"
      @new-project="handleNewProject"
    />
    <ThreeViewGenerationDialog
      v-if="store.projectId"
      v-model="isGenerationDialogOpen"
      :project-id="store.projectId"
    />
  </div>
</template>

<style scoped></style>
