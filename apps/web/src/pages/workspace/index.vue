<script setup lang="ts">
import { computed, ref } from 'vue'
import AppHeader from '@/pages/workspace/components/AppHeader.vue'
import EditorToolbar from '@/pages/workspace/components/EditorToolbar.vue'
import ObjectListPanel from '@/pages/workspace/components/ObjectListPanel.vue'
import PropertiesPanel from '@/pages/workspace/components/PropertiesPanel.vue'
import ParentSceneViewport from '@/pages/workspace/components/SceneViewport.vue'
import ProjectLibraryDrawer from '@/pages/workspace/components/ProjectLibraryDrawer.vue'
import ThreeViewGenerationDialog from '@/pages/workspace/components/ThreeViewGenerationDialog.vue'
import { useProjectStore } from '@/stores/use-project-store'
import { useAuthStore } from '@/stores/use-auth-store'
import { useUnsavedChangesGuard } from '@/composables/use-unsaved-changes-guard'
import { useProjectLibrary } from '@/pages/workspace/hooks/use-project-library'
import { useSceneEditing } from '@/pages/workspace/hooks/use-scene-editing'
import { useViewControls } from '@/pages/workspace/hooks/use-view-controls'
import { useWorkspaceShortcuts } from '@/pages/workspace/hooks/use-workspace-shortcuts'
import { useGlbTransfer } from '@/pages/workspace/hooks/use-glb-transfer'
import { useProjectActions } from '@/pages/workspace/hooks/use-project-actions'
import type { SceneViewportExposed, TransformMode } from '@/types'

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
const transformMode = ref<TransformMode>('translate')

const library = useProjectLibrary({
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
  duplicate: duplicateProject,
} = library

const {
  isLibraryOpen,
  isGenerationDialogOpen,
  saveProject,
  openLibrary,
  openProject,
  removeProject,
  requestGeneration,
  newProject,
  logout,
} = useProjectActions({ library, viewportRef })

const {
  addObject,
  duplicateSelected,
  select,
  rename,
  updateTransform,
  setColor,
  setGeometryParameter,
  commitTransform,
  setVisible,
  toggleVisible,
  removeObject,
  handleAssetError,
} = useSceneEditing()

const { showGrid, showAxes, toggleGrid, toggleAxes, resetView, focusSelection } =
  useViewControls(viewportRef)

const { isImporting, isExporting, importFile, exportGlb } = useGlbTransfer({
  viewportRef,
  onImported: () => {
    isLibraryOpen.value = false
  },
})

useWorkspaceShortcuts({ transformMode, onDuplicate: duplicateSelected })

// 未保存时拦截刷新/关闭，避免误丢作品
useUnsavedChangesGuard(isDirty)
</script>

<template>
  <div class="app-shell">
    <AppHeader
      :project-name="projectName"
      :is-dirty="isDirty"
      :is-saving="isSaving"
      :last-saved-at="lastSavedAt"
      :user-email="authStore.user?.email ?? ''"
      @update:project-name="store.setProjectName"
      @save="saveProject"
      @new-project="newProject"
      @open-library="openLibrary"
      @logout="logout"
    />

    <div v-loading="isOpening" element-loading-text="正在载入项目…" class="app-body">
      <aside class="app-body__side">
        <ObjectListPanel
          :objects="objects"
          :selected-id="selectedId"
          @select="select"
          @rename="rename"
          @toggle-visible="toggleVisible"
          @remove="removeObject"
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
          @add="addObject"
          @duplicate="duplicateSelected"
          @toggle-grid="toggleGrid"
          @toggle-axes="toggleAxes"
          @reset-view="resetView"
          @focus-selection="focusSelection"
          @import-file="importFile"
          @export="exportGlb"
          @generate-views="requestGeneration"
          @transform-mode="(mode: TransformMode) => (transformMode = mode)"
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
          @select="select"
          @camera-change="store.setCameraState"
          @transform-change="commitTransform"
          @asset-error="handleAssetError"
        />
      </main>

      <aside class="app-body__side app-body__side--right">
        <PropertiesPanel
          :object="selectedObject"
          @rename="rename"
          @transform="updateTransform"
          @color="setColor"
          @geometry-parameter="setGeometryParameter"
          @visible="setVisible"
          @remove="removeObject"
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
      @open="openProject"
      @duplicate="duplicateProject"
      @remove="removeProject"
      @new-project="newProject"
    />
    <ThreeViewGenerationDialog
      v-if="store.projectId"
      v-model="isGenerationDialogOpen"
      :project-id="store.projectId"
    />
  </div>
</template>

<style scoped></style>
