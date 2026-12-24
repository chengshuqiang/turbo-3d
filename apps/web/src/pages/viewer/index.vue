<script setup lang="ts">
import { ref } from 'vue'
import { useRoute } from 'vue-router'
import { ArrowLeft, Box, Download, Folder, Hide, Refresh } from '@element-plus/icons-vue'
import SceneViewport from '@/components/SceneViewport.vue'
import { useSceneViewer } from '@/pages/viewer/hooks/use-scene-viewer'
import {
  VIEWER_BACK_LABEL,
  VIEWER_EMPTY_IMAGE_SIZE,
  VIEWER_ERROR_DESCRIPTION,
  VIEWER_ERROR_TITLE,
  VIEWER_EXPORT_LABEL,
  VIEWER_HIDDEN_LABEL,
  VIEWER_HINT,
  VIEWER_LOADING_TEXT,
  VIEWER_OUTLINE_EMPTY,
  VIEWER_OUTLINE_INDENT_PX,
  VIEWER_OUTLINE_TITLE,
  VIEWER_READONLY_TAG,
  VIEWER_RESET_VIEW_LABEL,
  VIEWER_TITLE_FALLBACK,
  VIEWER_TRANSFORM_MODE,
} from '@/pages/viewer/constant'
import type { ViewerOutlineRow } from '@/pages/viewer/types'
import type { SceneViewportExposed } from '@/types'

const route = useRoute()
const viewportRef = ref<SceneViewportExposed | null>(null)

const {
  project,
  objects,
  groups,
  outline,
  selection,
  selectedObject,
  selectedGroup,
  isLoading,
  error,
  isExporting,
  selectRow,
  selectById,
  handleAssetError,
  exportGlb,
  resetView,
  backToHome,
  reload,
} = useSceneViewer({
  projectId: () => (typeof route.params.id === 'string' ? route.params.id : null),
  viewportRef,
})

function isActive(row: ViewerOutlineRow): boolean {
  return selection.value?.kind === row.kind && selection.value.id === row.id
}

function rowPadding(row: ViewerOutlineRow): string {
  return `${row.depth * VIEWER_OUTLINE_INDENT_PX + 8}px`
}
</script>

<template>
  <div class="viewer">
    <header class="viewer__header">
      <el-button text :icon="ArrowLeft" @click="backToHome">{{ VIEWER_BACK_LABEL }}</el-button>

      <div class="viewer__heading">
        <h1 class="viewer__title" :title="project?.name ?? VIEWER_TITLE_FALLBACK">
          {{ project?.name ?? VIEWER_TITLE_FALLBACK }}
        </h1>
        <el-tag size="small" type="info" effect="light" round>{{ VIEWER_READONLY_TAG }}</el-tag>
      </div>

      <div class="viewer__actions">
        <el-button size="small" plain :icon="Refresh" :disabled="!project" @click="resetView">
          {{ VIEWER_RESET_VIEW_LABEL }}
        </el-button>
        <el-button
          size="small"
          type="primary"
          :icon="Download"
          :loading="isExporting"
          :disabled="!project"
          @click="exportGlb"
        >
          {{ VIEWER_EXPORT_LABEL }}
        </el-button>
      </div>
    </header>

    <main class="viewer__body">
      <aside class="viewer__outline" aria-label="场景对象">
        <h2 class="viewer__outline-title">{{ VIEWER_OUTLINE_TITLE }}</h2>

        <p v-if="outline.length === 0" class="viewer__outline-empty">{{ VIEWER_OUTLINE_EMPTY }}</p>

        <ul v-else class="viewer__outline-list">
          <li v-for="row in outline" :key="`${row.kind}:${row.id}`">
            <button
              type="button"
              class="viewer__outline-item"
              :class="{
                'viewer__outline-item--active': isActive(row),
                'viewer__outline-item--hidden': !row.visible,
              }"
              :style="{ paddingLeft: rowPadding(row) }"
              :aria-pressed="isActive(row)"
              @click="selectRow(row)"
            >
              <el-icon class="viewer__outline-icon" aria-hidden="true">
                <Folder v-if="row.kind === 'group'" />
                <Box v-else />
              </el-icon>
              <span class="viewer__outline-name">{{ row.name }}</span>
              <span v-if="!row.visible" class="viewer__outline-hidden">
                <el-icon aria-hidden="true"><Hide /></el-icon>
                {{ VIEWER_HIDDEN_LABEL }}
              </span>
            </button>
          </li>
        </ul>

        <p class="viewer__hint">{{ VIEWER_HINT }}</p>
      </aside>

      <section
        v-loading="isLoading"
        :element-loading-text="VIEWER_LOADING_TEXT"
        class="viewer__stage"
      >
        <SceneViewport
          v-if="project && !error"
          ref="viewportRef"
          readonly
          :objects="objects"
          :groups="groups"
          :selection="selection"
          :selected-object="selectedObject"
          :selected-group="selectedGroup"
          :show-grid="true"
          :show-axes="true"
          :transform-mode="VIEWER_TRANSFORM_MODE"
          :project-id="project.id"
          @select="selectById"
          @asset-error="handleAssetError"
        />

        <div v-else-if="error" class="viewer__error">
          <el-empty :description="VIEWER_ERROR_TITLE" :image-size="VIEWER_EMPTY_IMAGE_SIZE">
            <p class="viewer__error-detail">{{ error ?? VIEWER_ERROR_DESCRIPTION }}</p>
            <div class="viewer__error-actions">
              <el-button size="small" @click="reload">重新加载</el-button>
              <el-button size="small" type="primary" plain @click="backToHome">
                {{ VIEWER_BACK_LABEL }}
              </el-button>
            </div>
          </el-empty>
        </div>
      </section>
    </main>
  </div>
</template>

<style scoped>
.viewer {
  display: flex;
  flex-direction: column;
  min-height: 100%;
  background: var(--app-bg);
}

.viewer__header {
  display: flex;
  align-items: center;
  gap: var(--app-space-md);
  min-height: var(--app-header-height);
  padding: var(--app-space-xs) var(--app-space-18);
  background: var(--app-surface);
  border-bottom: var(--app-hairline) solid var(--app-border);
  flex: 0 0 auto;
}

.viewer__heading {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
  min-width: 0;
  flex: 1 1 auto;
}

.viewer__title {
  overflow: hidden;
  color: var(--app-text-primary);
  font-size: var(--app-font-lg);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.viewer__actions {
  display: flex;
  gap: var(--app-space-xs);
  flex: 0 0 auto;
}

.viewer__body {
  display: flex;
  gap: var(--app-space-md);
  padding: var(--app-space-md);
  flex: 1 1 auto;
  min-height: 0;
}

.viewer__outline {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-xs);
  width: 260px;
  padding: var(--app-panel-padding);
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-panel-radius);
  background: var(--app-surface);
  flex: 0 0 auto;
  max-height: calc(100vh - var(--app-header-height) - var(--app-space-xl));
}

.viewer__outline-title {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.viewer__outline-list {
  display: flex;
  flex-direction: column;
  gap: var(--app-space-2);
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}

.viewer__outline-item {
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
  width: 100%;
  padding: var(--app-space-6) var(--app-space-8);
  border: var(--app-hairline) solid transparent;
  border-radius: var(--app-control-radius-sm);
  background: transparent;
  color: var(--app-text-primary);
  cursor: pointer;
  font: inherit;
  font-size: var(--app-font-sm);
  text-align: left;
}

.viewer__outline-item:hover {
  background: var(--app-surface-hover);
}

.viewer__outline-item--active {
  border-color: var(--primary-color);
  background: var(--app-primary-soft);
}

.viewer__outline-item:focus-visible {
  outline: var(--app-focus-ring-width) solid var(--primary-color);
  outline-offset: var(--app-hairline);
}

.viewer__outline-item--hidden .viewer__outline-name {
  color: var(--app-text-secondary);
  text-decoration: line-through;
}

.viewer__outline-icon {
  color: var(--app-text-secondary);
  flex: 0 0 auto;
}

.viewer__outline-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1 1 auto;
}

.viewer__outline-hidden {
  display: inline-flex;
  align-items: center;
  gap: var(--app-space-4);
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  flex: 0 0 auto;
}

.viewer__outline-empty,
.viewer__hint {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  line-height: 1.6;
}

.viewer__hint {
  margin-top: auto;
}

.viewer__stage {
  position: relative;
  display: flex;
  flex-direction: column;
  flex: 1 1 auto;
  min-width: 0;
}

.viewer__error {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1 1 auto;
  border: var(--app-hairline) dashed var(--app-border);
  border-radius: var(--app-panel-radius);
  background: var(--app-surface);
}

.viewer__error-detail {
  margin-bottom: var(--app-space-xs);
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
}

.viewer__error-actions {
  display: flex;
  justify-content: center;
  gap: var(--app-space-xs);
}

@media (max-width: 860px) {
  .viewer__body {
    flex-direction: column;
  }

  .viewer__outline {
    width: 100%;
    max-height: 200px;
  }
}
</style>
