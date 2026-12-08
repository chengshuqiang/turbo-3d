import type { Ref } from 'vue'
import type {
  CameraState,
  Project,
  ProjectSummary,
  SceneObject,
  Transform,
} from '@3d-studio/shared'

/** 变换面板中的三个分组。 */
export type TransformGroup = 'position' | 'rotation' | 'scale'
export type TransformMode = 'translate' | 'rotate' | 'scale'

/** 三维向量的轴键。 */
export type AxisKey = 'x' | 'y' | 'z'

/** 项目列表查询参数。 */
export interface ProjectListQuery {
  limit: number
  offset: number
}

/** 保存项目时提交的场景快照。 */
export interface SceneSnapshot {
  name: string
  description: string
  objects: SceneObject[]
  camera: CameraState | null
}

/** 载入项目后需要同步到状态层的字段。 */
export type LoadedProject = Pick<
  Project,
  'id' | 'name' | 'description' | 'objects' | 'camera' | 'updatedAt'
>

/** WebGL 检测结果。 */
export interface WebglSupportState {
  isSupported: Ref<boolean>
  isChecking: Ref<boolean>
}

/** 场景视口的对外方法集合。 */
export interface SceneViewportApi {
  containerRef: Ref<HTMLElement | null>
  canvasRef: Ref<HTMLCanvasElement | null>
  isReady: Ref<boolean>
  errorMessage: Ref<string | null>
  syncObjects: (objects: SceneObject[]) => void
  setSelected: (id: string | null) => void
  setGridVisible: (visible: boolean) => void
  setAxesVisible: (visible: boolean) => void
  setTransformMode: (mode: TransformMode) => void
  resetView: () => void
  focusSelected: () => boolean
  getCameraState: () => CameraState | null
  applyCameraState: (state: CameraState | null) => void
  exportGlb: (objectId?: string) => Promise<ArrayBuffer>
  validateGlb: (data: ArrayBuffer) => Promise<void>
}

/** SceneViewport 通过 defineExpose 暴露给父组件的方法。 */
export type SceneViewportExposed = Pick<
  SceneViewportApi,
  | 'resetView'
  | 'focusSelected'
  | 'getCameraState'
  | 'applyCameraState'
  | 'exportGlb'
  | 'validateGlb'
>

/** 视口初始化参数：DOM 引用由组件持有，钩子负责管理 Three.js 生命周期。 */
export interface SceneViewportOptions {
  containerRef: Ref<HTMLElement | null>
  canvasRef: Ref<HTMLCanvasElement | null>
  onSelect: (id: string | null) => void
  onCameraChange?: (state: CameraState) => void
  onTransformChange?: (id: string, transform: Transform) => void
  loadAsset?: (assetId: string) => Promise<ArrayBuffer>
  onAssetError?: (objectId: string, error: Error) => void
}

/** 项目库钩子的回调约定，避免钩子直接依赖 store。 */
export interface ProjectLibraryOptions {
  buildSnapshot: () => SceneSnapshot
  getCurrentProjectId: () => string | null
  onSaved: (project: Project) => void
  onLoaded: (project: Project) => void
  onRemoved: (projectId: string) => void
}

/** 项目库钩子返回的状态与方法。 */
export interface ProjectLibraryApi {
  projects: Ref<ProjectSummary[]>
  total: Ref<number>
  page: Ref<number>
  pageSize: Ref<number>
  isLoadingList: Ref<boolean>
  isSaving: Ref<boolean>
  isOpening: Ref<boolean>
  deletingId: Ref<string | null>
  listError: Ref<string | null>
  refresh: () => Promise<void>
  changePage: (nextPage: number, nextPageSize: number) => Promise<void>
  save: () => Promise<boolean>
  open: (projectId: string) => Promise<boolean>
  remove: (projectId: string) => Promise<void>
}
