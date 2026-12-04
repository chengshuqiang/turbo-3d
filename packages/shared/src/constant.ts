import type { PrimitiveType } from './types.js'

/** API 版本前缀，前后端共用，避免任一侧硬编码。 */
export const API_PREFIX = '/api/v1'
/** 会话接口与前端请求拦截器共用的 CSRF header 名称。 */
export const AUTH_CSRF_HEADER_NAME = 'x-csrf-token'

/** 分页默认值与可选值，遵循项目统一约定：20/50/100/200，默认 20。 */
export const DEFAULT_PAGE_SIZE = 20
export const PAGE_SIZE_OPTIONS = [20, 50, 100, 200] as const
export const MAX_PAGE_SIZE = 200

/** 字段长度与数值边界，供 zod 校验与前端输入框约束共用。 */
export const PROJECT_NAME_MAX_LENGTH = 80
export const PROJECT_DESCRIPTION_MAX_LENGTH = 300
export const OBJECT_NAME_MAX_LENGTH = 60
export const SCENE_MAX_OBJECTS = 200
export const COORDINATE_ABS_MAX = 10000
export const ROTATION_ABS_MAX = 3600
export const SCALE_MIN = 0.01
export const SCALE_MAX = 100

/** 新对象默认颜色。 */
export const DEFAULT_OBJECT_COLOR = '#009b62'

/** 支持的基础几何体类型顺序，决定工具栏按钮顺序。 */
export const PRIMITIVE_TYPES: readonly PrimitiveType[] = ['box', 'sphere', 'cylinder', 'plane']

/** 类型的中文展示名，API 校验错误与前端 UI 共用同一套文案。 */
export const PRIMITIVE_LABELS: Record<PrimitiveType, string> = {
  box: '立方体',
  sphere: '球体',
  cylinder: '圆柱体',
  plane: '平面',
}

/** 颜色格式校验规则（不含透明通道）。 */
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/
