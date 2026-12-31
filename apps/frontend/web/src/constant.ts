/**
 * 前端常量集中管理。禁止在组件中散落魔法数字与硬编码地址。
 * 与后端共享的边界值（分页、长度、缩放范围）来自 @3d-studio/shared，
 * 这里只放前端专属的展示与 3D 渲染参数。
 */

import type { ProjectListScope, ProjectVisibility } from '@3d-studio/shared'

/**
 * API 服务地址兜底值（**不含**版本前缀）。
 * 版本前缀统一由 @3d-studio/shared 的 `API_PREFIX` 拼接，避免出现双重前缀。
 */
export const DEFAULT_API_BASE_URL = 'http://localhost:4000'

/** 认证服务地址兜底值（独立部署，端口 4020）。 */
export const DEFAULT_AUTH_BASE_URL = 'http://localhost:4020'

/** 请求超时时间（毫秒）。 */
export const REQUEST_TIMEOUT_MS = 15_000

/** Access Token 静默刷新：到期前 2 分钟触发，最短延迟避免频繁请求。 */
export const TOKEN_REFRESH_AHEAD_MS = 120_000
export const MIN_TOKEN_REFRESH_DELAY_MS = 10_000
/** 匿名状态下被唤醒时的会话探测节流：避免切换标签页就发一次刷新请求。 */
export const SESSION_PROBE_MIN_INTERVAL_MS = 15_000

export const EXPORT_URL_REVOKE_DELAY_MS = 1_000

/** 项目默认信息。 */
export const DEFAULT_PROJECT_NAME = '未命名场景'
export const DEFAULT_PROJECT_DESCRIPTION = ''

/** 新对象命名的起始序号。 */
export const OBJECT_NAME_START_INDEX = 1
export const DUPLICATE_OBJECT_SUFFIX = ' 副本'
export const OBJECT_DUPLICATE_OFFSET_X = 0.75

/** 新建组的命名：`组 1`、`组 2`… */
export const GROUP_NAME_PREFIX = '组'
export const GROUP_NAME_START_INDEX = 1

/** 视图与交互文案。 */
export const APP_TITLE = '3D Studio'
export const APP_SUBTITLE = '浏览器端 3D 建模工作区'
export const EMPTY_SCENE_HINT = '场景为空，使用工具栏添加基础几何体'
export const EMPTY_SCENE_READONLY_TITLE = '场景为空'
export const EMPTY_SCENE_READONLY_HINT = '该场景没有可展示的对象'
export const EMPTY_SELECTION_HINT = '选中对象后可编辑位置、旋转、缩放与颜色'
export const WEBGL_UNSUPPORTED_TITLE = '当前浏览器无法创建 3D 渲染上下文'
export const WEBGL_UNSUPPORTED_MESSAGE =
  '请确认浏览器已启用硬件加速或 WebGL，并尝试升级浏览器后重新打开页面。'

/** WebGL 上下文探测参数：不因性能不佳而拒绝创建，避免误判为不支持。 */
export const WEBGL_CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  failIfMajorPerformanceCaveat: false,
}

/** 主题模式持久化键与暗色类名（Element Plus 的暗色变量挂在 html.dark 上）。 */
export const THEME_STORAGE_KEY = '3d-studio:theme'
export const THEME_DARK_CLASS = 'dark'
export const THEME_LABEL_TO_DARK = '切换到深色模式'
export const THEME_LABEL_TO_LIGHT = '切换到浅色模式'

/** 场景列表分页起始页码。 */
export const GALLERY_FIRST_PAGE = 1

/** 首页「我的场景」只查自己的项目；资源库只查公开作品。 */
export const SCENE_SCOPE_OWN: ProjectListScope = 'own'
export const SCENE_SCOPE_PUBLIC: ProjectListScope = 'public'

/** 可见性文案与标签样式：状态不能只用颜色表达，因此同时显示文字。 */
export const VISIBILITY_LABELS: Readonly<Record<ProjectVisibility, string>> = {
  private: '私有',
  public: '公开',
}

export const VISIBILITY_TAG_TYPES: Readonly<Record<ProjectVisibility, 'info' | 'success'>> = {
  private: 'info',
  public: 'success',
}

/** 卡片操作与归属标签：自己的场景进入编辑，他人公开场景进入只读查看。 */
export const SCENE_ACTION_EDIT = '编辑'
export const SCENE_ACTION_VIEW = '只读查看'
export const SCENE_ACTION_DELETE = '删除场景'
export const SCENE_ACTION_MAKE_PUBLIC = '设为公开'
export const SCENE_ACTION_MAKE_PRIVATE = '设为私有'
export const SCENE_OWN_BADGE = '我的场景'
export const SCENE_SHARED_BADGE = '他人分享'

/** 空状态插图尺寸。 */
export const SCENE_EMPTY_IMAGE_SIZE = 72

/** 顶部导航文案。 */
export const NAV_HOME_LABEL = '我的场景'
export const NAV_LIBRARY_LABEL = '资源库'

/** 路由切换 loading 的延迟显示时间：短于此时间的切换不显示骨架屏，避免闪烁。 */
export const ROUTE_LOADING_DELAY_MS = 120
/** 骨架屏最短显示时间：避免出现后立刻消失造成闪一下。 */
export const ROUTE_LOADING_MIN_VISIBLE_MS = 420

/** 页面骨架屏占位的卡片数量。 */
export const PAGE_SKELETON_CARD_COUNT = 6

/** 操作反馈文案。 */
export const MESSAGE_SAVE_SUCCESS = '项目已保存到本地'
export const MESSAGE_OPEN_SUCCESS = '项目已载入'
export const MESSAGE_DELETE_SUCCESS = '项目已删除'
export const MESSAGE_DUPLICATE_SUCCESS = '项目已复制'
export const MESSAGE_SAVE_REQUIRED = '请先填写场景名称'
export const MESSAGE_OBJECT_LIMIT_REACHED = '已达到单个场景的对象数量上限'
export const MESSAGE_GROUP_LIMIT_REACHED = '已达到单个场景的组数量上限'
export const MESSAGE_GROUP_SELECTION_REQUIRED = '请先选中要合入组的对象'
export const MESSAGE_GROUP_DISBANDED = '已解散组，成员对象保留在场景中'
export const MESSAGE_GROUP_DELETED = '组及其内容已删除'
export const MESSAGE_GROUP_DELETE_EMPTY = '该组没有成员，确定删除吗？此操作不可撤销。'
export const MESSAGE_GROUP_DELETE_PREFIX = '将同时删除组内的'
export const MESSAGE_GROUP_DELETE_SUFFIX = '此操作不可撤销。'
export const GROUP_DELETE_CONFIRM_TITLE = '删除组'
export const GROUP_DELETE_CONFIRM_BUTTON = '删除'
export const GROUP_DELETE_CONFIRM_CANCEL = '取消'
export const MESSAGE_DEFAULT_ERROR = '操作失败，请稍后重试'
export const MESSAGE_SESSION_EXPIRED = '登录已过期，请重新登录'
export const MESSAGE_DISMISS_MS = 2_600

/** GLB 导出共用参数：整场景文件名与 MIME 类型，编辑页与只读查看页一致。 */
export const EXPORT_SCENE_FILE_NAME = 'scene.glb'
export const GLB_MIME_TYPE = 'model/gltf-binary'

/** 撤销栈上限：只保留最近的场景修改，避免快照无限增长。 */
export const SCENE_HISTORY_LIMIT = 50

/** 监控上报：兜底 flush 间隔、单次上报条数与本地队列上限。 */
export const MONITOR_REPORT_INTERVAL_MS = 10_000
export const MONITOR_REPORT_BATCH_SIZE = 20
export const MONITOR_MAX_QUEUE_SIZE = 500

/** 3D 场景渲染参数。 */
export const SCENE_BACKGROUND_COLOR = '#f3f5f8'
export const SCENE_FOG_NEAR = 30
export const SCENE_FOG_FAR = 90
export const CAMERA_FOV = 45
export const CAMERA_NEAR = 0.1
export const CAMERA_FAR = 500
export const CAMERA_DEFAULT_POSITION = { x: 7, y: 6, z: 9 }
export const CAMERA_DEFAULT_TARGET = { x: 0, y: 0.5, z: 0 }
/**
 * 相机状态写入业务层时保留的小数位。
 * OrbitControls 每帧按球坐标回算位置，会产生 7.000000000000001 这类长尾，
 * 不收敛会让「默认视角」与「首次上报」被判为不同状态。
 */
export const CAMERA_STATE_PRECISION = 3
export const ORBIT_MIN_DISTANCE = 1.5
export const ORBIT_MAX_DISTANCE = 80
/** 聚焦模型时为视锥保留的额外边距。 */
export const CAMERA_FOCUS_PADDING = 1.25
export const ORBIT_DAMPING_FACTOR = 0.08
/** 限制俯仰角，防止相机穿到地面以下看到“反面世界”。 */
export const ORBIT_MAX_POLAR_ANGLE = Math.PI * 0.495
export const MAX_PIXEL_RATIO = 2
export const GRID_SIZE = 20
export const GRID_DIVISIONS = 20
export const GRID_COLOR_CENTER = '#a9b4c4'
export const GRID_COLOR_LINES = '#d3dae4'
export const AXES_SIZE = 3
export const GROUND_SHADOW_OPACITY = 0.16
export const GROUND_SHADOW_SIZE = 60
export const MATERIAL_ROUGHNESS = 0.45
export const MATERIAL_METALNESS = 0.05
export const LIGHT_INTENSITY_HEMISPHERE = 1.4
export const LIGHT_INTENSITY_DIRECTIONAL = 2.2
export const LIGHT_POSITION = { x: 6, y: 10, z: 8 }
export const SHADOW_MAP_SIZE = 1024
export const SELECTION_BOX_COLOR = '#009b62'

/** 几何体默认尺寸：所有基础体按 1 单位包围盒处理（球体/圆柱为直径 1）。 */
export const PRIMITIVE_SIZE = 1
export const SPHERE_WIDTH_SEGMENTS = 32
export const SPHERE_HEIGHT_SEGMENTS = 24
export const CYLINDER_RADIAL_SEGMENTS = 32
/** 平面几何体默认竖直朝向相机，绕 X 轴旋转 -90° 后贴合地面。 */
export const PLANE_BASE_ROTATION_X = -Math.PI / 2

/** 立方体/球体/圆柱体默认贴地摆放时的高度（包围盒高度一半）。 */
export const GROUND_SITTING_OFFSET_Y = PRIMITIVE_SIZE / 2

/** 新增对象在 X 轴上的间距，避免连续添加时彼此完全重叠。 */
export const NEW_OBJECT_SPACING_X = 1.5

/** 角度转弧度系数：shared 中以角度存储旋转，渲染层转换。 */
export const DEGREES_TO_RADIANS = Math.PI / 180
export const RADIANS_TO_DEGREES = 180 / Math.PI

/**
 * 组变换合成/分解时保留的小数位。
 * 只用于消除浮点长尾（1e-16 级别噪声），不影响用户可见精度。
 */
export const TRANSFORM_MATH_PRECISION = 6

/** 阴影相机与地面辅助平面的摆放参数。 */
export const SHADOW_CAMERA_BOUNDS = 15
export const SHADOW_CAMERA_NEAR = 0.5
export const SHADOW_CAMERA_FAR = 60
export const GROUND_PLANE_OFFSET_Y = -0.001
export const AXES_OFFSET_Y = 0.002
export const SELECTION_HELPER_RENDER_ORDER = 1

/** 拾取交互：按下与抬起位移小于该阈值视为点击，避免旋转视角时误选。 */
export const CLICK_DRAG_THRESHOLD_PX = 5

/** 数值输入精度与步进（位置/旋转的取值范围来自 shared 的边界常量）。 */
export const TRANSFORM_INPUT_STEP = 0.1
export const ROTATION_INPUT_STEP = 1
export const NUMBER_PRECISION = 2

/** 颜色选择器预设色板。 */
export const COLOR_PRESET = [
  '#009b62',
  '#22c55e',
  '#f97316',
  '#ef4444',
  '#a855f7',
  '#14b8a6',
  '#eab308',
  '#64748b',
]

/** 分页尺寸遵循项目统一约定：20/50/100/200，默认 20（来源 shared 常量）。 */
export const DEFAULT_LIST_LIMIT = 20

/** 导入 GLB 时节点无名称的兜底前缀。 */
export const IMPORTED_MESH_FALLBACK_NAME = '网格'

/** 对象类型文案：层级、视口与属性面板共用，避免各写一份。 */
export const IMPORTED_MESH_TYPE_LABEL = '导入模型'
export const PRESET_MESH_TYPE_LABEL = '预设模型'

/**
 * 预设模型在渲染层 GLB 缓存里的键前缀。
 * 预设与项目上传资源共用同一份解析缓存，用前缀区分两者的加载来源。
 */
export const PRESET_SCENE_CACHE_PREFIX = 'preset:'

/**
 * 三视图图片尺寸解析参数（PNG/JPEG 文件头格式魔数，非可调业务参数）。
 * 只读取头部信息，避免为了校验尺寸把整图解码进内存。
 */
export const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47] as const
export const PNG_MIN_BYTES = 24
export const PNG_WIDTH_OFFSET = 16
export const PNG_HEIGHT_OFFSET = 20
export const JPEG_START_MARKER = [0xff, 0xd8] as const
export const JPEG_MARKER_PREFIX = 0xff
export const JPEG_SOS_MARKER = 0xda
export const JPEG_SOF_MARKER_MIN = 0xc0
export const JPEG_SOF_MARKER_MAX = 0xc3
export const JPEG_MIN_BYTES = 12
export const JPEG_SEGMENT_HEADER_BYTES = 2
export const JPEG_MARKER_LOOKAHEAD_BYTES = 4
export const JPEG_MIN_SEGMENT_BYTES = 2
export const JPEG_SOF_MIN_SEGMENT_BYTES = 7
export const JPEG_HEIGHT_OFFSET = 5
export const JPEG_WIDTH_OFFSET = 7
