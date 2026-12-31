import type {
  ApiPageMeta,
  GeometryParameterDefinition,
  GeometryParameterKey,
  PrimitiveType,
  ProjectListScope,
  ProjectVisibility,
  SceneObjectType,
} from './types.ts'

/** API 版本前缀，前后端共用，避免任一侧硬编码。 */
export const API_PREFIX = '/api/v1'

/** 统一响应外壳的业务状态码与默认成功提示。 */
export const API_SUCCESS_CODE = 200
export const API_SUCCESS_MESSAGE = '操作成功'
/** 会话接口与前端请求拦截器共用的 CSRF header 名称。 */
export const AUTH_CSRF_HEADER_NAME = 'x-csrf-token'

/** 场景可见性枚举：校验、默认值与前端选项共用同一份来源。 */
export const PROJECT_VISIBILITIES: readonly ProjectVisibility[] = ['private', 'public']
/** 新建项目默认私有，避免误把作品公开。 */
export const DEFAULT_PROJECT_VISIBILITY: ProjectVisibility = 'private'
/** 项目列表查询范围枚举；默认只查自己的项目，首页与资源库分别显式传 `own`、`public`。 */
export const PROJECT_LIST_SCOPES: readonly ProjectListScope[] = ['own', 'visible', 'public']
export const DEFAULT_PROJECT_LIST_SCOPE: ProjectListScope = 'own'

/** 分页默认值与可选值，遵循项目统一约定：20/50/100/200，默认 20。 */
export const DEFAULT_PAGE_SIZE = 20
export const PAGE_SIZE_OPTIONS = [20, 50, 100, 200] as const
export const MAX_PAGE_SIZE = 200

/** 由偏移量推导分页元信息，保证前后端分页口径一致。 */
export function toPageMeta(total: number, offset: number, pageSize: number): ApiPageMeta {
  return {
    totalPage: Math.ceil(total / pageSize),
    curPage: Math.floor(offset / pageSize) + 1,
    pageSize,
  }
}

/** 字段长度与数值边界，供 zod 校验与前端输入框约束共用。 */
export const PROJECT_NAME_MAX_LENGTH = 80
export const PROJECT_DESCRIPTION_MAX_LENGTH = 300
export const OBJECT_NAME_MAX_LENGTH = 60
export const GROUP_NAME_MAX_LENGTH = 60
export const SCENE_MAX_OBJECTS = 200
export const SCENE_MAX_GROUPS = 100
/** 组嵌套最大层数（根级组算第 1 层），避免深层嵌套拖慢层级渲染与变换合成。 */
export const GROUP_MAX_DEPTH = 32
export const MAX_SCENE_ASSET_BYTES = 20 * 1024 * 1024
export const MAX_REFERENCE_IMAGE_BYTES = 10 * 1024 * 1024
export const MAX_PROJECT_ASSET_COUNT = 500
export const MAX_REFERENCE_IMAGE_DIMENSION = 4096
export const MAX_IMPORTED_MESH_COUNT = 1000
export const MAX_IMPORTED_NODE_COUNT = 5000
export const MAX_IMPORTED_ACCESSOR_ELEMENTS = 10_000_000
export const COORDINATE_ABS_MAX = 10000
export const ROTATION_ABS_MAX = 3600
export const SCALE_MIN = 0.01
export const SCALE_MAX = 100

/** 导入模型节点路径：从场景根节点起的子节点索引链，如 `0/3/1`。 */
export const IMPORTED_NODE_PATH_MAX_LENGTH = 256
export const IMPORTED_NODE_PATH_PATTERN = /^\d+(?:\/\d+)*$/

/** 新对象默认颜色。 */
export const DEFAULT_OBJECT_COLOR = '#009b62'

/** 支持的基础网格顺序，决定工具栏按钮顺序。 */
export const PRIMITIVE_TYPES: readonly PrimitiveType[] = [
  'box',
  'sphere',
  'cylinder',
  'plane',
  'cone',
  'torus',
  'capsule',
  'icosphere',
  'dodecahedron',
  'torusKnot',
]

/** 类型的中文展示名，API 校验错误与前端 UI 共用同一套文案。 */
export const PRIMITIVE_LABELS: Record<PrimitiveType, string> = {
  box: '立方体',
  sphere: '球体',
  cylinder: '圆柱体',
  plane: '平面',
  cone: '圆锥体',
  torus: '圆环',
  capsule: '胶囊体',
  icosphere: '二十面体',
  dodecahedron: '十二面体',
  torusKnot: '环面结',
}

/** 判断类型是否为可编辑的基础几何体；导入模型与预设模型都没有几何参数。 */
export function isPrimitiveType(type: SceneObjectType): type is PrimitiveType {
  return (PRIMITIVE_TYPES as readonly string[]).includes(type)
}

const dimension = (
  key: GeometryParameterKey,
  label: string,
  defaultValue: number,
): GeometryParameterDefinition => ({
  key,
  label,
  defaultValue,
  min: 0.05,
  max: 100,
  step: 0.1,
  precision: 2,
})

const segments = (
  key: GeometryParameterKey,
  label: string,
  defaultValue: number,
  min = 3,
  max = 64,
): GeometryParameterDefinition => ({
  key,
  label,
  defaultValue,
  min,
  max,
  step: 1,
  precision: 0,
})

/** 各网格可编辑参数的默认值和 UI 边界，前后端共同使用。 */
export const GEOMETRY_PARAMETERS_BY_TYPE: Record<
  PrimitiveType,
  readonly GeometryParameterDefinition[]
> = {
  box: [
    dimension('width', '宽度', 1),
    dimension('height', '高度', 1),
    dimension('depth', '深度', 1),
  ],
  sphere: [
    dimension('radius', '半径', 0.5),
    segments('widthSegments', '横向细分', 32),
    segments('heightSegments', '纵向细分', 24, 2, 64),
  ],
  cylinder: [
    dimension('radiusTop', '顶部半径', 0.5),
    dimension('radiusBottom', '底部半径', 0.5),
    dimension('height', '高度', 1),
    segments('radialSegments', '径向细分', 32),
  ],
  plane: [dimension('width', '宽度', 1), dimension('height', '高度', 1)],
  cone: [
    dimension('radius', '底部半径', 0.5),
    dimension('height', '高度', 1),
    segments('radialSegments', '径向细分', 32),
  ],
  torus: [
    dimension('radius', '环半径', 0.5),
    dimension('tube', '管半径', 0.15),
    segments('radialSegments', '径向细分', 16),
    segments('tubularSegments', '管体细分', 64),
  ],
  capsule: [
    dimension('radius', '半径', 0.35),
    dimension('length', '柱体长度', 0.8),
    segments('capSegments', '端部细分', 4, 1),
    segments('radialSegments', '径向细分', 12),
  ],
  icosphere: [dimension('radius', '半径', 0.5), segments('detail', '细分等级', 1, 0, 5)],
  dodecahedron: [dimension('radius', '半径', 0.5), segments('detail', '细分等级', 0, 0, 5)],
  torusKnot: [
    dimension('radius', '环半径', 0.5),
    dimension('tube', '管半径', 0.12),
    segments('tubularSegments', '管体细分', 64),
    segments('radialSegments', '径向细分', 8),
    segments('p', '路径 P', 2, 1, 10),
    segments('q', '路径 Q', 3, 1, 10),
  ],
}

/** 参数缺失或来自旧项目时，按类型补齐稳定的默认值。 */
export function withGeometryDefaults(
  type: PrimitiveType,
  parameters: Partial<Record<GeometryParameterKey, number>> = {},
): Partial<Record<GeometryParameterKey, number>> {
  return Object.fromEntries(
    GEOMETRY_PARAMETERS_BY_TYPE[type].map(({ key, defaultValue }) => [
      key,
      parameters[key] ?? defaultValue,
    ]),
  )
}

/** 颜色格式校验规则（不含透明通道）。 */
export const HEX_COLOR_PATTERN = /^#[0-9a-fA-F]{6}$/
