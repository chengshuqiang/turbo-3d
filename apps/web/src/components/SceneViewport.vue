<script setup lang="ts">
import { ref } from 'vue'
import type { CameraState, SceneGroup, SceneObject, Transform } from '@3d-studio/shared'
import { useScenePropsSync } from '@/composables/use-scene-props-sync'
import { useSceneViewport } from '@/composables/use-scene-viewport'
import { useWebglSupport } from '@/composables/use-webgl-support'
import { fetchProjectAsset } from '@/api/project-api'
import { fetchPresetModel } from '@/api/preset-model-api'
import { describeError } from '@/api/errors'
import {
  EMPTY_SCENE_HINT,
  EMPTY_SCENE_READONLY_HINT,
  EMPTY_SCENE_READONLY_TITLE,
  WEBGL_UNSUPPORTED_MESSAGE,
  WEBGL_UNSUPPORTED_TITLE,
} from '@/constant'
import { getObjectTypeLabel } from '@/utils/object-label'
import type { SceneSelection, SceneViewportExposed, TransformMode } from '@/types'

const props = defineProps<{
  objects: SceneObject[]
  groups: SceneGroup[]
  selection: SceneSelection | null
  selectedObject: SceneObject | null
  selectedGroup: SceneGroup | null
  showGrid: boolean
  showAxes: boolean
  transformMode: TransformMode
  projectId: string | null
  /** 只读查看：关闭 Gizmo，仅保留选中高亮。 */
  readonly?: boolean
}>()

const emit = defineEmits<{
  select: [id: string | null]
  'camera-change': [state: CameraState]
  'transform-change': [selection: SceneSelection, transform: Transform]
  'asset-error': [id: string, message: string]
}>()

const { isSupported } = useWebglSupport()

const containerRef = ref<HTMLElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)

const {
  isReady,
  errorMessage,
  syncObjects,
  setSelected,
  setGridVisible,
  setAxesVisible,
  setTransformMode,
  setTransformEnabled,
  resetView,
  focusSelected,
  getCameraState,
  applyCameraState,
  exportGlb,
  inspectGlb,
} = useSceneViewport({
  containerRef,
  canvasRef,
  onSelect: (id) => emit('select', id),
  onCameraChange: (state) => emit('camera-change', state),
  onTransformChange: (selection, transform) => emit('transform-change', selection, transform),
  loadAsset: async (assetId) => {
    if (!props.projectId) {
      throw new Error('项目尚未保存，无法读取模型资源')
    }
    return fetchProjectAsset(props.projectId, assetId)
  },
  loadPreset: (presetId) => fetchPresetModel(presetId),
  onAssetError: (id, error) => emit('asset-error', id, describeError(error)),
})

// 每个 watcher 都把 isReady 作为触发源之一：SceneManager 尚未创建时先跳过，
// 创建完成后由 isReady 变化触发一次补发，避免初始状态丢失。
useScenePropsSync({
  objects: () => props.objects,
  groups: () => props.groups,
  selection: () => props.selection,
  showGrid: () => props.showGrid,
  showAxes: () => props.showAxes,
  transformMode: () => props.transformMode,
  transformEnabled: () => props.readonly !== true,
  isReady,
  syncObjects,
  setSelected,
  setGridVisible,
  setAxesVisible,
  setTransformMode,
  setTransformEnabled,
})

defineExpose<SceneViewportExposed>({
  resetView,
  focusSelected,
  getCameraState,
  applyCameraState,
  exportGlb,
  inspectGlb,
})
</script>

<template>
  <div ref="containerRef" class="viewport">
    <canvas v-show="isSupported" ref="canvasRef" class="viewport__canvas" aria-label="3D 视图" />

    <div v-if="!isSupported" class="viewport__state">
      <el-alert :title="WEBGL_UNSUPPORTED_TITLE" type="error" :closable="false" show-icon>
        {{ WEBGL_UNSUPPORTED_MESSAGE }}
      </el-alert>
    </div>

    <div v-else-if="errorMessage" class="viewport__state">
      <el-alert title="3D 渲染初始化失败" type="error" :closable="false" show-icon>
        {{ errorMessage }}
      </el-alert>
    </div>

    <div v-else-if="objects.length === 0" class="viewport__hint">
      <strong>{{ readonly ? EMPTY_SCENE_READONLY_TITLE : '从空场景开始' }}</strong>
      <span>{{ readonly ? EMPTY_SCENE_READONLY_HINT : EMPTY_SCENE_HINT }}</span>
    </div>

    <div v-if="selectedObject?.visible" class="viewport__selection" role="status">
      <span class="viewport__selection-indicator" aria-hidden="true" />
      <span class="viewport__selection-name">{{ selectedObject.name }}</span>
      <span class="viewport__selection-type">{{ getObjectTypeLabel(selectedObject) }}</span>
    </div>

    <div v-else-if="selectedGroup" class="viewport__selection" role="status">
      <span class="viewport__selection-indicator" aria-hidden="true" />
      <span class="viewport__selection-name">{{ selectedGroup.name }}</span>
      <span class="viewport__selection-type">组</span>
    </div>

    <div v-if="isSupported" class="viewport__legend" role="note">
      左键旋转 · 滚轮缩放 · 右键平移
    </div>
  </div>
</template>

<style scoped>
.viewport {
  position: relative;
  flex: 1 1 auto;
  min-height: 320px;
  border-radius: var(--app-panel-radius);
  overflow: hidden;
  background: var(--app-viewport-bg);
  border: var(--app-hairline) solid var(--app-border);
  box-shadow: var(--app-panel-shadow);
}

.viewport__canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
}

.viewport__state {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--app-space-xl);
  background: var(--app-surface);
}

.viewport__hint {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: grid;
  gap: var(--app-space-4);
  min-width: 240px;
  padding: var(--app-space-lg) var(--app-space-20);
  border-radius: var(--app-panel-radius);
  background: color-mix(in srgb, var(--app-surface) 94%, transparent);
  border: var(--app-hairline) solid var(--app-border);
  color: var(--app-text-secondary);
  font-size: var(--app-font-sm);
  text-align: center;
  pointer-events: none;
  box-shadow: var(--app-overlay-shadow);
}

.viewport__hint strong {
  color: var(--app-text-primary);
  font-size: var(--app-font-md);
  font-weight: 600;
}

.viewport__selection {
  position: absolute;
  left: var(--app-space-14);
  bottom: var(--app-space-12);
  display: flex;
  align-items: center;
  gap: var(--app-space-xs);
  max-width: min(60%, 360px);
  padding: var(--app-space-8) var(--app-space-sm);
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-control-radius);
  background: color-mix(in srgb, var(--app-surface) 94%, transparent);
  box-shadow: var(--app-panel-shadow);
  pointer-events: none;
}

.viewport__selection-indicator {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--primary-color);
  flex: 0 0 auto;
}

.viewport__selection-name {
  overflow: hidden;
  color: var(--app-text-primary);
  font-size: var(--app-font-xs);
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.viewport__selection-type {
  color: var(--app-text-secondary);
  font-size: var(--app-font-xs);
  white-space: nowrap;
}

.viewport__legend {
  position: absolute;
  right: var(--app-space-12);
  bottom: var(--app-space-12);
  padding: var(--app-space-4) var(--app-space-8);
  border: var(--app-hairline) solid var(--app-border);
  border-radius: var(--app-control-radius);
  font-size: var(--app-font-xs);
  color: var(--app-text-secondary);
  background: color-mix(in srgb, var(--app-surface) 94%, transparent);
  pointer-events: none;
}
</style>
