import { ref } from 'vue'
import type { Ref } from 'vue'
import { useProjectStore } from '@/stores/use-project-store'
import type { SceneViewportExposed } from '@/types'
import type { ViewControlsApi } from '@/pages/workspace/types'

/**
 * 视图辅助钩子：网格/坐标轴开关与视角动作。
 * 重置视角或聚焦后会主动把相机状态同步回 store，保持“默认视角不算脏”的判定。
 */
export function useViewControls(viewportRef: Ref<SceneViewportExposed | null>): ViewControlsApi {
  const store = useProjectStore()
  const showGrid = ref(true)
  const showAxes = ref(true)

  function toggleGrid(): void {
    showGrid.value = !showGrid.value
  }

  function toggleAxes(): void {
    showAxes.value = !showAxes.value
  }

  function resetView(): void {
    viewportRef.value?.resetView()
    const state = viewportRef.value?.getCameraState()
    if (state) {
      store.setCameraState(state)
    }
  }

  function focusSelection(): void {
    if (!viewportRef.value?.focusSelected()) {
      return
    }
    const state = viewportRef.value.getCameraState()
    if (state) {
      store.setCameraState(state)
    }
  }

  return { showGrid, showAxes, toggleGrid, toggleAxes, resetView, focusSelection }
}
