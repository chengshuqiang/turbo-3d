import type { ComputedRef, Ref } from 'vue'
import type {
  CameraState,
  Project,
  ProjectListScope,
  ProjectSummary,
  ProjectTemplateId,
  SceneGroup,
  SceneObject,
  Transform,
  Vec3,
} from '@3d-studio/shared'

/** 变换面板中的三个分组。 */
export type TransformGroup = 'position' | 'rotation' | 'scale'
export type TransformMode = 'translate' | 'rotate' | 'scale'

/** 视口/属性面板中可被选中的场景节点类型。 */
export type SceneSelectionKind = 'object' | 'group'

/** 当前选中的场景节点：对象或组（Gizmo 与属性面板按类型分发）。 */
export interface SceneSelection {
  kind: SceneSelectionKind
  id: string
}

/** 层级中可被拖动/移动的节点引用：对象或组，用于调整归属与嵌套关系。 */
export interface SceneNodeRef {
  kind: SceneSelectionKind
  id: string
}

/** 认证状态：启动恢复会话期间为 initializing。 */
export type AuthStatus = 'initializing' | 'authenticated' | 'anonymous' | 'error'

/** 图片像素尺寸，用于三视图上传前的边界校验。 */
export interface ImageDimensions {
  width: number
  height: number
}

/** 登录页的两种表单模式。 */
export type AuthFormMode = 'login' | 'register'

/** 工具栏变换模式按钮的展示配置。 */
export interface TransformModeOption {
  value: TransformMode
  label: string
  shortcut: string
}

/** 三维向量的轴键。 */
export type AxisKey = 'x' | 'y' | 'z'

/** 导入 GLB 中扫描到的一个网格节点。 */
export interface GlbMeshDescriptor {
  /** 从 `gltf.scene` 根节点起的子节点索引链，如 `0/3/1`。 */
  nodePath: string
  /** 节点自带名称，可能为空。 */
  name: string
  /** 节点在世界空间中的位置；旋转与缩放在渲染时从资源重新计算。 */
  position: Vec3
}

/** GLB 扫描结果；蒙皮网格会被跳过，数量用于导入提示。 */
export interface GlbInspection {
  meshes: GlbMeshDescriptor[]
  skippedSkinnedCount: number
}

/** 项目列表查询参数。 */
export interface ProjectListQuery {
  limit: number
  offset: number
  /** `own` 只看自己的项目（工作区项目库），`visible` 追加他人公开的场景（首页场景库）。 */
  scope: ProjectListScope
}

/** 保存项目时提交的场景快照。 */
export interface SceneSnapshot {
  name: string
  description: string
  objects: SceneObject[]
  groups: SceneGroup[]
  camera: CameraState | null
}

/** 载入项目后需要同步到状态层的字段。 */
export type LoadedProject = Pick<
  Project,
  'id' | 'name' | 'description' | 'objects' | 'groups' | 'camera' | 'updatedAt'
>

/** 撤销栈里的场景快照：只包含对象与组，不含相机与选择集。 */
export interface SceneHistorySnapshot {
  objects: SceneObject[]
  groups: SceneGroup[]
}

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
  syncObjects: (objects: SceneObject[], groups: SceneGroup[]) => void
  setSelected: (selection: SceneSelection | null) => void
  setGridVisible: (visible: boolean) => void
  setAxesVisible: (visible: boolean) => void
  setTransformMode: (mode: TransformMode) => void
  /** 只读查看页关闭 Gizmo，仅保留选中高亮。 */
  setTransformEnabled: (enabled: boolean) => void
  resetView: () => void
  focusSelected: () => boolean
  getCameraState: () => CameraState | null
  applyCameraState: (state: CameraState | null) => void
  exportGlb: (selection?: SceneSelection) => Promise<ArrayBuffer>
  inspectGlb: (data: ArrayBuffer) => Promise<GlbInspection>
}

/** SceneViewport 通过 defineExpose 暴露给父组件的方法。 */
export type SceneViewportExposed = Pick<
  SceneViewportApi,
  'resetView' | 'focusSelected' | 'getCameraState' | 'applyCameraState' | 'exportGlb' | 'inspectGlb'
>

/** 视口初始化参数：DOM 引用由组件持有，钩子负责管理 Three.js 生命周期。 */
export interface SceneViewportOptions {
  containerRef: Ref<HTMLElement | null>
  canvasRef: Ref<HTMLCanvasElement | null>
  onSelect: (id: string | null) => void
  onCameraChange?: (state: CameraState) => void
  onTransformChange?: (selection: SceneSelection, transform: Transform) => void
  loadAsset?: (assetId: string) => Promise<ArrayBuffer>
  /** 读取内置预设模型 GLB；预设随前端静态发布，不经过项目资源接口。 */
  loadPreset?: (presetId: string) => Promise<ArrayBuffer>
  onAssetError?: (objectId: string, error: Error) => void
}

/**
 * 视口 props → Three.js 的同步参数。
 * 组件只提供取值函数与视口动作，同步时机由 composable 负责。
 */
export interface SceneSyncOptions {
  objects: () => SceneObject[]
  groups: () => SceneGroup[]
  selection: () => SceneSelection | null
  showGrid: () => boolean
  showAxes: () => boolean
  transformMode: () => TransformMode
  /** 只读模式下关闭 Gizmo；编辑页恒为 true。 */
  transformEnabled: () => boolean
  isReady: Ref<boolean>
  syncObjects: (objects: SceneObject[], groups: SceneGroup[]) => void
  setSelected: (selection: SceneSelection | null) => void
  setGridVisible: (visible: boolean) => void
  setAxesVisible: (visible: boolean) => void
  setTransformMode: (mode: TransformMode) => void
  setTransformEnabled: (enabled: boolean) => void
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
  totalPage: Ref<number>
  page: Ref<number>
  pageSize: Ref<number>
  isLoadingList: Ref<boolean>
  isSaving: Ref<boolean>
  isOpening: Ref<boolean>
  deletingId: Ref<string | null>
  duplicatingId: Ref<string | null>
  listError: Ref<string | null>
  refresh: () => Promise<void>
  changePage: (nextPage: number, nextPageSize: number) => Promise<void>
  save: () => Promise<boolean>
  open: (projectId: string) => Promise<boolean>
  remove: (projectId: string) => Promise<void>
  duplicate: (projectId: string) => Promise<void>
}

/** 组变换数学中使用的四元数结构。 */
export interface Quat {
  x: number
  y: number
  z: number
  w: number
}

/** 界面主题模式。 */
export type ThemeMode = 'light' | 'dark'

/** 场景列表公共能力：分页、加载与打开场景，首页与资源库共用。 */
export interface SceneGalleryApi {
  projects: Ref<ProjectSummary[]>
  totalPage: Ref<number>
  page: Ref<number>
  pageSize: Ref<number>
  isLoading: Ref<boolean>
  error: Ref<string | null>
  userEmail: ComputedRef<string>
  refresh: () => Promise<void>
  changePage: (nextPage: number, nextPageSize: number) => Promise<void>
  openScene: (project: ProjectSummary) => Promise<void>
  createScene: (templateId: ProjectTemplateId) => Promise<void>
  logout: () => Promise<void>
}
