/**
 * 工作区页面专属常量：只在 workspace 页面内使用的展示与交互参数。
 * 跨页面通用常量放 `src/constant.ts`，跨端边界值放 `@3d-studio/shared`。
 */

import type { AxisKey, TransformMode, TransformModeOption } from '@/types'
import type { ThreeViewField } from '@/pages/workspace/types'
import { GLB_MIME_TYPE } from '@/constant'

/** 项目库分页起始页码。 */
export const FIRST_PAGE_INDEX = 1

/** 项目库抽屉宽度（Element Plus 抽屉尺寸参数）。 */
export const PROJECT_LIBRARY_DRAWER_SIZE = '720px'

/** 空状态插图尺寸（Element Plus 空状态参数）。 */
export const EMPTY_STATE_IMAGE_SIZE = 72

/** 场景层级里每一级嵌套的缩进像素。 */
export const HIERARCHY_INDENT_PX = 14

/** 工具栏变换模式按钮；顺序与快捷键提示在此统一维护。 */
export const TRANSFORM_MODE_OPTIONS: readonly TransformModeOption[] = [
  { value: 'translate', label: '移动', shortcut: 'G' },
  { value: 'rotate', label: '旋转', shortcut: 'R' },
  { value: 'scale', label: '缩放', shortcut: 'S' },
]

/** 三维向量轴顺序，属性面板与向量输入共用。 */
export const AXIS_KEYS: readonly AxisKey[] = ['x', 'y', 'z']

/** 键盘快捷键 → 变换模式（G/R/S）。 */
export const TRANSFORM_SHORTCUT_MODES: Readonly<Record<string, TransformMode>> = {
  g: 'translate',
  r: 'rotate',
  s: 'scale',
}

/** 复制选中对象的快捷键字母（配合 Ctrl/⌘）。 */
export const DUPLICATE_SHORTCUT_KEY = 'd'

/** 合入组 / 解散组的快捷键字母（配合 Ctrl/⌘，解散再加 Shift）。 */
export const GROUP_SHORTCUT_KEY = 'g'

/** 撤销场景修改的快捷键字母（配合 Ctrl/⌘，不带 Shift）。 */
export const UNDO_SHORTCUT_KEY = 'z'

/** 输入类元素聚焦时不抢占快捷键。 */
export const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"]'

/** 打开他人场景时的提示：已自动切换为只读查看。 */
export const MESSAGE_FOREIGN_SCENE = '该场景属于其他用户，已切换为只读查看'

/** 导入模型只接受 GLB 扩展名。 */
export const GLB_FILE_EXTENSION = '.glb'

/** “添加模型”下拉里预设模型命令的前缀，用于与基础几何体类型区分。 */
export const PRESET_COMMAND_PREFIX = 'preset:'

/** 导入 GLB 时自动创建项目的命名与描述兜底文案。 */
export const IMPORT_PROJECT_FALLBACK_NAME = '导入模型项目'
export const IMPORT_OBJECT_FALLBACK_NAME = '导入模型'
export const IMPORT_PROJECT_DESCRIPTION = '从 GLB 文件导入的模型项目。'

/** 导出 GLB 的文件名（整场景文件名与 MIME 类型在 `@/constant` 中与查看页共用）。 */
export const EXPORT_SELECTION_FILE_NAME = 'model.glb'

/** 文件选择框的 accept 过滤值。 */
export const GLB_FILE_ACCEPT = `${GLB_FILE_EXTENSION},${GLB_MIME_TYPE}`

/** 三视图上传槽位：顺序决定表单展示顺序。 */
export const THREE_VIEW_FIELDS: readonly ThreeViewField[] = [
  { key: 'front', label: '正视图' },
  { key: 'side', label: '侧视图' },
  { key: 'top', label: '俯视图' },
]
