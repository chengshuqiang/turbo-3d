/**
 * 工作区页面专属类型：组件 props、页面 hooks 的入参与返回值。
 * 跨页面复用的类型（视口、项目库）放在 `src/types/index.ts`。
 */

import type { ComputedRef, Ref } from 'vue'
import type {
  GenerationTaskResponse,
  GeometryParameterDefinition,
  GeometryParameterKey,
  PresetModelId,
  PrimitiveType,
  ProjectSummary,
  ProjectTemplateId,
  SceneGroup,
  SceneObject,
  Transform,
  Vec3,
} from '@3d-studio/shared'
import type {
  AxisKey,
  ProjectLibraryApi,
  SceneNodeRef,
  SceneSelection,
  SceneViewportExposed,
  TransformGroup,
  TransformMode,
} from '@/types'

/** GLB 导出范围：整个场景或当前选中对象。 */
export type ExportScope = 'scene' | 'selected'

/** 三视图上传槽位标识。 */
export type ThreeViewKey = 'front' | 'side' | 'top'

/** 三视图槽位的静态展示配置。 */
export interface ThreeViewField {
  key: ThreeViewKey
  label: string
}

/** 三视图单个槽位的表单状态。 */
export interface ThreeViewInput {
  label: string
  file: File | null
  previewUrl: string | null
}

/** 三视图表单的完整状态。 */
export type ThreeViewInputs = Record<ThreeViewKey, ThreeViewInput>

/** 三视图生成钩子的入参。 */
export interface ThreeViewGenerationOptions {
  projectId: () => string
}

/** 三视图生成钩子的返回值。 */
export interface ThreeViewGenerationApi {
  views: ThreeViewInputs
  isSubmitting: Ref<boolean>
  task: Ref<GenerationTaskResponse | null>
  handleFileChange: (key: ThreeViewKey, event: Event) => Promise<void>
  removeFile: (key: ThreeViewKey) => void
  submitGeneration: () => Promise<void>
}

/** 场景对象编辑钩子的返回值：只暴露动作，状态仍归 Pinia。 */
export interface SceneEditingApi {
  addObject: (type: PrimitiveType) => void
  addPreset: (presetId: PresetModelId) => void
  duplicateSelected: () => void
  select: (id: string | null) => void
  setSelection: (nodes: SceneNodeRef[]) => void
  selectGroup: (id: string | null) => void
  rename: (id: string, name: string) => void
  updateTransform: (id: string, group: TransformGroup, axis: AxisKey, value: number) => void
  setColor: (id: string, color: string) => void
  setGeometryParameter: (id: string, key: GeometryParameterKey, value: number) => void
  commitTransform: (selection: SceneSelection, transform: Transform) => void
  setVisible: (id: string, visible: boolean) => void
  toggleVisible: (id: string) => void
  removeObject: (id: string) => void
  addGroup: () => void
  groupSelection: () => void
  ungroupSelection: (groupId?: string) => void
  deleteGroup: (groupId: string) => void
  moveNodes: (nodes: SceneNodeRef[], parentGroupId: string | null) => void
  undoScene: () => void
  renameGroup: (id: string, name: string) => void
  updateGroupTransform: (id: string, group: TransformGroup, axis: AxisKey, value: number) => void
  setGroupVisible: (id: string, visible: boolean) => void
  toggleGroupVisible: (id: string) => void
  handleAssetError: (id: string, message: string) => void
}

/** 层级中的组行：深度用于缩进，成员数量用于右侧提示。 */
export interface SceneHierarchyGroupRow {
  kind: 'group'
  group: SceneGroup
  depth: number
  objectCount: number
  childGroupCount: number
}

/** 层级中的对象行：深度 = 所在组的深度 + 1。 */
export interface SceneHierarchyObjectRow {
  kind: 'object'
  object: SceneObject
  depth: number
}

/** 扁平化的层级行，按父子顺序展开，组件只需顺序渲染。 */
export type SceneHierarchyRow = SceneHierarchyGroupRow | SceneHierarchyObjectRow

/** 场景层级钩子的返回值：扁平行 + 折叠、选择与拖拽状态。 */
export interface SceneHierarchyApi {
  rows: ComputedRef<SceneHierarchyRow[]>
  draggingNodes: Ref<SceneNodeRef[]>
  dropTargetGroupId: Ref<string | null>
  isCollapsed: (groupId: string) => boolean
  toggleCollapsed: (groupId: string) => void
  revealGroup: (groupId: string) => void
  /**
   * 把一次点击解析成新的选择集：单击替换、Ctrl/⌘ 切换、Shift 按行连选。
   * 返回结果由调用方交给 store，钩子本身不持有业务状态。
   */
  resolveSelection: (node: SceneNodeRef, event: MouseEvent) => SceneNodeRef[]
  beginDrag: (node: SceneNodeRef) => void
  endDrag: () => void
  setDropTarget: (groupId: string | null) => void
  canDropInto: (groupId: string | null) => boolean
}

/** 场景层级钩子的入参：数据来自 store，钩子只负责派生结构。 */
export interface SceneHierarchyOptions {
  groups: () => SceneGroup[]
  objects: () => SceneObject[]
  selectedNodes: () => SceneNodeRef[]
}

/** 视图辅助（网格、坐标轴、视角）钩子的返回值。 */
export interface ViewControlsApi {
  showGrid: Ref<boolean>
  showAxes: Ref<boolean>
  toggleGrid: () => void
  toggleAxes: () => void
  resetView: () => void
  focusSelection: () => void
}

/** 快捷键钩子参数：变换模式与场景动作由页面提供。 */
export interface WorkspaceShortcutOptions {
  transformMode: Ref<TransformMode>
  onDuplicate: () => void
  onGroup: () => void
  onUngroup: () => void
  canGroup: () => boolean
  canUngroup: () => boolean
}

/** GLB 导入导出钩子的入参。 */
export interface GlbTransferOptions {
  viewportRef: Ref<SceneViewportExposed | null>
  onImported: () => void
}

/** GLB 导入导出钩子的返回值。 */
export interface GlbTransferApi {
  isImporting: Ref<boolean>
  isExporting: Ref<boolean>
  importFile: (file: File) => Promise<void>
  exportGlb: (scope: ExportScope) => Promise<void>
}

/** 项目动作钩子的入参。 */
export interface ProjectActionsOptions {
  library: ProjectLibraryApi
  viewportRef: Ref<SceneViewportExposed | null>
  /** 用模板初始化草稿场景；由路由钩子提供，保证 URL 与场景状态一致。 */
  applyTemplate: (templateId: ProjectTemplateId) => void
}

/** 项目动作钩子的返回值（保存、新建、打开、删除、返回场景库、登出）。 */
export interface ProjectActionsApi {
  isLibraryOpen: Ref<boolean>
  isGenerationDialogOpen: Ref<boolean>
  saveProject: () => Promise<void>
  openLibrary: () => Promise<void>
  openProject: (projectId: string) => Promise<void>
  removeProject: (project: ProjectSummary) => Promise<void>
  requestGeneration: () => Promise<void>
  newProject: (templateId?: ProjectTemplateId) => Promise<void>
  openHome: () => Promise<void>
  logout: () => Promise<void>
}

/** 工作区路由钩子的入参。 */
export interface WorkspaceRouteOptions {
  viewportRef: Ref<SceneViewportExposed | null>
}

/** 工作区路由钩子的返回值。 */
export interface WorkspaceRouteApi {
  isRouteLoading: Ref<boolean>
  /** 用模板初始化草稿场景；新建项目与 `/editor?template=` 共用。 */
  applyTemplate: (templateId: ProjectTemplateId) => void
}

/** 工具栏钩子的入参：只负责把用户操作转成事件。 */
export interface EditorToolbarOptions {
  onAdd: (type: PrimitiveType) => void
  onAddPreset: (presetId: PresetModelId) => void
  onImportFile: (file: File) => void
}

/** 工具栏钩子的返回值。 */
export interface EditorToolbarApi {
  handleFileChange: (event: Event) => void
  handleAddCommand: (command: string | number | object) => void
}

/** 可重命名的层级条目（对象或组）。 */
export interface RenameTarget {
  id: string
  name: string
}

/** 对象列表重命名钩子的入参。 */
export interface ObjectRenameOptions {
  onRename: (id: string, name: string) => void
}

/** 对象列表重命名钩子的返回值。 */
export interface ObjectRenameApi {
  editingId: Ref<string | null>
  draftName: Ref<string>
  setNameInputRef: (instance: unknown) => void
  startRename: (target: RenameTarget) => Promise<void>
  commitRename: () => void
  cancelRename: () => void
}

/** 属性面板中组编辑钩子的入参。 */
export interface GroupEditorOptions {
  group: () => SceneGroup | null
  onRename: (id: string, name: string) => void
  onTransform: (id: string, group: TransformGroup, axis: AxisKey, value: number) => void
  onVisible: (id: string, visible: boolean) => void
  onUngroup: (id: string) => void
  onDelete: (id: string) => void
}

/** 属性面板中组编辑钩子的返回值。 */
export interface GroupEditorApi {
  nameDraft: Ref<string>
  commitName: () => void
  handleVisibleChange: (value: string | number | boolean) => void
  handleVectorUpdate: (group: TransformGroup, next: Vec3) => void
  handleUngroup: () => void
  handleDeleteGroup: () => void
}

/** 属性面板钩子的入参：对象读取与事件回传由组件提供。 */
export interface PropertyEditorOptions {
  object: () => SceneObject | null
  onRename: (id: string, name: string) => void
  onTransform: (id: string, group: TransformGroup, axis: AxisKey, value: number) => void
  onColor: (id: string, color: string) => void
  onGeometryParameter: (id: string, key: GeometryParameterKey, value: number) => void
  onVisible: (id: string, visible: boolean) => void
  onRemove: (id: string) => void
}

/** 属性面板钩子的返回值。 */
export interface PropertyEditorApi {
  nameDraft: Ref<string>
  geometryParameters: ComputedRef<readonly GeometryParameterDefinition[]>
  commitName: () => void
  handleColorChange: (value: string | null) => void
  getGeometryValue: (key: GeometryParameterKey, defaultValue: number) => number
  handleGeometryChange: (key: GeometryParameterKey, value: number | undefined) => void
  handleVisibleChange: (value: string | number | boolean) => void
  handleVectorUpdate: (group: TransformGroup, next: Vec3) => void
  handleRemove: () => void
}
