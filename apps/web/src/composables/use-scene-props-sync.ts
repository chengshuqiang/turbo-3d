import { watch } from 'vue'
import type { SceneSyncOptions } from '@/types'

/**
 * 把组件 props 单向同步到 Three.js 视口（store → props → SceneManager）。
 *
 * 每个 watcher 都把 `isReady` 作为触发源之一：SceneManager 尚未创建时先跳过，
 * 创建完成后由 `isReady` 变化触发一次补发，避免初始状态丢失。
 */
export function useScenePropsSync(options: SceneSyncOptions): void {
  watch(
    [options.objects, options.groups, options.isReady],
    () => {
      if (options.isReady.value) {
        options.syncObjects(options.objects(), options.groups())
      }
    },
    { deep: true, immediate: true },
  )

  watch(
    [options.selection, options.isReady],
    () => {
      if (options.isReady.value) {
        options.setSelected(options.selection())
      }
    },
    { immediate: true },
  )

  watch(
    [options.showGrid, options.isReady],
    () => {
      if (options.isReady.value) {
        options.setGridVisible(options.showGrid())
      }
    },
    { immediate: true },
  )

  watch(
    [options.showAxes, options.isReady],
    () => {
      if (options.isReady.value) {
        options.setAxesVisible(options.showAxes())
      }
    },
    { immediate: true },
  )

  watch(
    [options.transformMode, options.isReady],
    () => {
      if (options.isReady.value) {
        options.setTransformMode(options.transformMode())
      }
    },
    { immediate: true },
  )

  watch(
    [options.transformEnabled, options.isReady],
    () => {
      if (options.isReady.value) {
        options.setTransformEnabled(options.transformEnabled())
      }
    },
    { immediate: true },
  )
}
