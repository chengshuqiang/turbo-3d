/**
 * 工作区页面专属类型：组件 props、页面 hooks 的入参与返回值。
 * 跨页面复用的类型（视口、项目库）放在 `src/types/index.ts`。
 */

import type { ComputedRef, Ref } from 'vue'
import type {
  GenerationTaskResponse,
  GeometryParameterDefinition,
  GeometryParameterKey,
  PrimitiveType,
  ProjectSummary,
  ProjectTemplateId,
  SceneObject,
  Transform,
  Vec3,
} from '@3d-studio/shared'
import type {
  AxisKey,
  ProjectLibraryApi,
  SceneViewportExposed,
  TransformGroup,
  TransformMode,
} from '../../types'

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
  duplicateSelected: () => void
  select: (id: string | null) => void
  rename: (id: string, name: string) => void
  updateTransform: (id: string, group: TransformGroup, axis: AxisKey, value: number) => void
  setColor: (id: string, color: string) => void
  setGeometryParameter: (id: string, key: GeometryParameterKey, value: number) => void
  commitTransform: (id: string, transform: Transform) => void
  setVisible: (id: string, visible: boolean) => void
  toggleVisible: (id: string) => void
  removeObject: (id: string) => void
  handleAssetError: (id: string, message: string) => void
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

/** 快捷键钩子参数：变换模式由页面持有，复制动作由场景编辑钩子提供。 */
export interface WorkspaceShortcutOptions {
  transformMode: Ref<TransformMode>
  onDuplicate: () => void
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
}

/** 项目动作钩子的返回值（保存、新建、打开、删除、登出）。 */
export interface ProjectActionsApi {
  isLibraryOpen: Ref<boolean>
  isGenerationDialogOpen: Ref<boolean>
  saveProject: () => Promise<void>
  openLibrary: () => Promise<void>
  openProject: (projectId: string) => Promise<void>
  removeProject: (project: ProjectSummary) => Promise<void>
  requestGeneration: () => Promise<void>
  newProject: (templateId?: ProjectTemplateId) => Promise<void>
  logout: () => Promise<void>
}

/** 工具栏钩子的入参：只负责把用户操作转成事件。 */
export interface EditorToolbarOptions {
  onAdd: (type: PrimitiveType) => void
  onImportFile: (file: File) => void
}

/** 工具栏钩子的返回值。 */
export interface EditorToolbarApi {
  handleFileChange: (event: Event) => void
  handleAddCommand: (command: string | number | object) => void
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
  startRename: (object: SceneObject) => Promise<void>
  commitRename: () => void
  cancelRename: () => void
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
