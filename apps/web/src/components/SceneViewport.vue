<script setup lang="ts">
import { ref, watch } from 'vue'
import type { CameraState, SceneObject, Transform } from '@3d-studio/shared'
import { useSceneViewport } from '@/composables/use-scene-viewport'
import { useWebglSupport } from '@/composables/use-webgl-support'
import { EMPTY_SCENE_HINT, WEBGL_UNSUPPORTED_MESSAGE, WEBGL_UNSUPPORTED_TITLE } from '@/constant'
import type { SceneViewportExposed, TransformMode } from '@/types'

const props = defineProps<{
  objects: SceneObject[]
  selectedId: string | null
  showGrid: boolean
  showAxes: boolean
  transformMode: TransformMode
}>()

const emit = defineEmits<{
  select: [id: string | null]
  'camera-change': [state: CameraState]
  'transform-change': [id: string, transform: Transform]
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
  getCameraState,
  applyCameraState,
} = useSceneViewport({
  containerRef,
  canvasRef,
  onSelect: (id) => emit('select', id),
  onCameraChange: (state) => emit('camera-change', state),
  onTransformChange: (id, transform) => emit('transform-change', id, transform),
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

defineExpose<SceneViewportExposed>({ resetView, getCameraState, applyCameraState })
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
      {{ EMPTY_SCENE_HINT }}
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
  border-radius: var(--app-panel-radius);
  overflow: hidden;
  background: var(--app-viewport-bg);
  border: 1px solid var(--app-border);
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
  bottom: 24px;
  transform: translateX(-50%);
  padding: 8px 14px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--app-surface) 88%, transparent);
  border: 1px dashed var(--app-border-strong);
  color: var(--app-text-secondary);
  font-size: 12px;
  pointer-events: none;
}

.viewport__legend {
  position: absolute;
  right: 12px;
  bottom: 10px;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 12px;
  color: var(--app-text-secondary);
  background: color-mix(in srgb, var(--app-surface) 80%, transparent);
  pointer-events: none;
}
</style>
