/**
 * 只读查看页专属类型。
 */

import type { ComputedRef, Ref } from 'vue'
import type { Project, SceneGroup, SceneObject } from '@3d-studio/shared'
import type { SceneSelection, SceneViewportExposed } from '@/types'

/** 只读大纲中的一行；`depth` 用于缩进，`visible` 用于给出隐藏状态提示。 */
export interface ViewerOutlineRow {
  kind: 'object' | 'group'
  id: string
  name: string
  depth: number
  visible: boolean
}

/** 查看页钩子的入参：项目 ID 与视口引用由页面提供。 */
export interface SceneViewerOptions {
  projectId: () => string | null
  viewportRef: Ref<SceneViewportExposed | null>
}

/** 查看页钩子返回的只读状态与动作。 */
export interface SceneViewerApi {
  project: Ref<Project | null>
  objects: Ref<SceneObject[]>
  groups: Ref<SceneGroup[]>
  outline: ComputedRef<ViewerOutlineRow[]>
  selection: ComputedRef<SceneSelection | null>
  selectedObject: ComputedRef<SceneObject | null>
  selectedGroup: ComputedRef<SceneGroup | null>
  isLoading: Ref<boolean>
  error: Ref<string | null>
  isExporting: Ref<boolean>
  selectRow: (row: ViewerOutlineRow) => void
  /** 视口点击选中：按 ID 判断是对象还是组。 */
  selectById: (id: string | null) => void
  handleAssetError: (id: string, message: string) => void
  exportGlb: () => Promise<void>
  resetView: () => void
  backToHome: () => Promise<void>
  reload: () => Promise<void>
}
