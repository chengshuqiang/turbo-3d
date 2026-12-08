<script setup lang="ts">
import { ref, watch } from 'vue'
import { PRIMITIVE_LABELS } from '@3d-studio/shared'
import type { CameraState, SceneObject, Transform } from '@3d-studio/shared'
import { useSceneViewport } from '@/composables/use-scene-viewport'
import { useWebglSupport } from '@/composables/use-webgl-support'
import { fetchProjectAsset } from '@/api/project-api'
import { describeError } from '@/api/errors'
import { EMPTY_SCENE_HINT, WEBGL_UNSUPPORTED_MESSAGE, WEBGL_UNSUPPORTED_TITLE } from '@/constant'
import type { SceneViewportExposed, TransformMode } from '@/types'

const props = defineProps<{
  objects: SceneObject[]
  selectedId: string | null
  selectedObject: SceneObject | null
  showGrid: boolean
  showAxes: boolean
  transformMode: TransformMode
  projectId: string | null
}>()

const emit = defineEmits<{
  select: [id: string | null]
  'camera-change': [state: CameraState]
  'transform-change': [id: string, transform: Transform]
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
  resetView,
  focusSelected,
  getCameraState,
  applyCameraState,
  exportGlb,
  validateGlb,
} = useSceneViewport({
  containerRef,
  canvasRef,
  onSelect: (id) => emit('select', id),
  onCameraChange: (state) => emit('camera-change', state),
  onTransformChange: (id, transform) => emit('transform-change', id, transform),
  loadAsset: async (assetId) => {
    if (!props.projectId) {
      throw new Error('项目尚未保存，无法读取模型资源')
    }
    return fetchProjectAsset(props.projectId, assetId)
  },
  onAssetError: (id, error) => emit('asset-error', id, describeError(error)),
})

// 每个 watcher 都把 isReady 作为触发源之一：SceneManager 尚未创建时先跳过，
// 创建完成后由 isReady 变化触发一次补发，避免初始状态丢失。
watch(
  [() => props.objects, isReady],
  () => {
    if (isReady.value) {
      syncObjects(props.objects)
    }
  },
  { deep: true, immediate: true },
)

watch(
  [() => props.selectedId, isReady],
  () => {
    if (isReady.value) {
      setSelected(props.selectedId)
    }
  },
  { immediate: true },
)

watch(
  [() => props.showGrid, isReady],
  () => {
    if (isReady.value) {
      setGridVisible(props.showGrid)
    }
  },
  { immediate: true },
)

watch(
  [() => props.showAxes, isReady],
  () => {
    if (isReady.value) {
      setAxesVisible(props.showAxes)
    }
  },
  { immediate: true },
)

watch(
  [() => props.transformMode, isReady],
  () => {
    if (isReady.value) {
      setTransformMode(props.transformMode)
    }
  },
  { immediate: true },
)

defineExpose<SceneViewportExposed>({
  resetView,
  focusSelected,
  getCameraState,
  applyCameraState,
  exportGlb,
  validateGlb,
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
      <strong>从空场景开始</strong>
      <span>{{ EMPTY_SCENE_HINT }}</span>
    </div>

    <div v-if="selectedObject?.visible" class="viewport__selection" role="status">
      <span class="viewport__selection-indicator" aria-hidden="true" />
      <span class="viewport__selection-name">{{ selectedObject.name }}</span>
      <span class="viewport__selection-type">{{
        selectedObject.type === 'importedMesh' ? '导入模型' : PRIMITIVE_LABELS[selectedObject.type]
      }}</span>
    </div>

    <div v-if="isSupported" class="viewport__legend" aria-hidden="true">
      左键旋转 · 滚轮缩放 · 右键平移
    </div>
  </div>
</template>

<style scoped>
.viewport {
  position: relative;
  flex: 1 1 auto;
  min-height: 320px;
  border-radius: 16px;
  overflow: hidden;
  background: var(--app-viewport-bg);
  border: 1px solid var(--app-border);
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
  padding: 24px;
  background: var(--app-surface);
}

.viewport__hint {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  display: grid;
  gap: 5px;
  min-width: 240px;
  padding: 16px 20px;
  border-radius: 14px;
  background: color-mix(in srgb, var(--app-surface) 94%, transparent);
  border: 1px solid var(--app-border);
  color: var(--app-text-secondary);
  font-size: 13px;
  text-align: center;
  pointer-events: none;
  box-shadow: 0 8px 24px rgb(0 0 0 / 6%);
}

.viewport__hint strong {
  color: var(--app-text-primary);
  font-size: 14px;
  font-weight: 600;
}

.viewport__selection {
  position: absolute;
  left: 14px;
  bottom: 12px;
  display: flex;
  align-items: center;
  gap: 8px;
  max-width: min(60%, 360px);
  padding: 7px 10px;
  border: 1px solid var(--app-border);
  border-radius: 10px;
  background: color-mix(in srgb, var(--app-surface) 94%, transparent);
  box-shadow: 0 2px 8px rgb(0 0 0 / 5%);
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
  font-size: 12px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.viewport__selection-type {
  color: var(--app-text-secondary);
  font-size: 11px;
  white-space: nowrap;
}

.viewport__legend {
  position: absolute;
  right: 12px;
  bottom: 13px;
  padding: 5px 9px;
  border: 1px solid var(--app-border);
  border-radius: 8px;
  font-size: 11px;
  color: var(--app-text-secondary);
  background: color-mix(in srgb, var(--app-surface) 94%, transparent);
  pointer-events: none;
}
</style>
