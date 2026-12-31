import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { CameraState, SceneGroup, SceneObject } from '@3d-studio/shared'
import { SceneManager } from '@/three/scene-manager'
import { WEBGL_UNSUPPORTED_MESSAGE } from '@/constant'
import type {
  GlbInspection,
  SceneSelection,
  SceneViewportApi,
  SceneViewportOptions,
  TransformMode,
} from '@/types'

/**
 * 视口生命周期钩子：创建/销毁 SceneManager，并把业务操作转发给它。
 * 组件只负责模板与 props 同步，不直接持有 Three.js 对象。
 */
export function useSceneViewport(options: SceneViewportOptions): SceneViewportApi {
  const { containerRef, canvasRef } = options
  const isReady = ref(false)
  const errorMessage = ref<string | null>(null)

  let manager: SceneManager | null = null

  function initialize(): void {
    const container = containerRef.value
    const canvas = canvasRef.value
    if (!container || !canvas) {
      return
    }
    try {
      manager = new SceneManager({
        container,
        canvas,
        onSelect: options.onSelect,
        ...(options.onCameraChange ? { onCameraChange: options.onCameraChange } : {}),
        ...(options.onTransformChange ? { onTransformChange: options.onTransformChange } : {}),
        ...(options.loadAsset ? { loadAsset: options.loadAsset } : {}),
        ...(options.loadPreset ? { loadPreset: options.loadPreset } : {}),
        ...(options.onAssetError ? { onAssetError: options.onAssetError } : {}),
      })
      isReady.value = true
    } catch (error) {
      errorMessage.value =
        error instanceof Error && error.message ? error.message : WEBGL_UNSUPPORTED_MESSAGE
      manager?.dispose()
      manager = null
      isReady.value = false
    }
  }

  function syncObjects(objects: SceneObject[], groups: SceneGroup[]): void {
    manager?.syncObjects(objects, groups)
  }

  function setSelected(selection: SceneSelection | null): void {
    manager?.setSelected(selection)
  }

  function setGridVisible(visible: boolean): void {
    manager?.setGridVisible(visible)
  }

  function setAxesVisible(visible: boolean): void {
    manager?.setAxesVisible(visible)
  }

  function setTransformMode(mode: TransformMode): void {
    manager?.setTransformMode(mode)
  }

  function setTransformEnabled(enabled: boolean): void {
    manager?.setTransformEnabled(enabled)
  }

  function resetView(): void {
    manager?.resetView()
  }

  function focusSelected(): boolean {
    return manager?.focusSelected() ?? false
  }

  function getCameraState(): CameraState | null {
    return manager ? manager.getCameraState() : null
  }

  function applyCameraState(state: CameraState | null): void {
    manager?.applyCameraState(state)
  }

  async function exportGlb(selection?: SceneSelection): Promise<ArrayBuffer> {
    if (!manager) {
      throw new Error('3D 视口尚未就绪')
    }
    return manager.exportGlb(selection)
  }

  async function inspectGlb(data: ArrayBuffer): Promise<GlbInspection> {
    if (!manager) {
      throw new Error('3D 视口尚未就绪')
    }
    return manager.inspectGlb(data)
  }

  onMounted(initialize)

  onBeforeUnmount(() => {
    manager?.dispose()
    manager = null
    isReady.value = false
  })

  return {
    containerRef,
    canvasRef,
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
  }
}
