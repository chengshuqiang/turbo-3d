/**
 * 只读查看页专属常量。
 */

import type { TransformMode } from '@/types'

/** 页头标题兜底文案与说明。 */
export const VIEWER_TITLE_FALLBACK = '场景查看'
export const VIEWER_READONLY_TAG = '只读'
export const VIEWER_BACK_LABEL = '返回场景库'
export const VIEWER_LOADING_TEXT = '正在载入场景…'
export const VIEWER_HINT = '只读查看：可以旋转视角、选中对象并导出 GLB，但不能修改场景内容。'

/** 大纲面板。 */
export const VIEWER_OUTLINE_TITLE = '场景对象'
export const VIEWER_OUTLINE_EMPTY = '场景中还没有对象'
export const VIEWER_HIDDEN_LABEL = '已隐藏'

/** 导出、视角与错误状态。 */
export const VIEWER_EXPORT_LABEL = '导出 GLB'
export const VIEWER_RESET_VIEW_LABEL = '重置视角'
export const MESSAGE_VIEWER_EXPORT_SUCCESS = '场景已导出为 GLB'
export const VIEWER_ERROR_TITLE = '无法查看该场景'
export const VIEWER_ERROR_DESCRIPTION = '该场景可能已被删除，或作者已将其设为私有。'
export const VIEWER_EMPTY_IMAGE_SIZE = 72

/**
 * 只读视口不挂载 Gizmo，变换模式仅为满足视口接口而传入，
 * 取工具栏默认值以便与编辑页保持一致。
 */
export const VIEWER_TRANSFORM_MODE: TransformMode = 'translate'

/** 大纲缩进：每一级嵌套的像素。 */
export const VIEWER_OUTLINE_INDENT_PX = 14
