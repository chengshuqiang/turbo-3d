/**
 * 前后端共享的数据契约。
 *
 * 这里是 API 请求/响应类型的唯一来源：`apps/backend/*` 用它做校验与序列化，
 * `apps/frontend/*` 用它标注请求返回值与组件 props。任何一侧需要新增字段，
 * 都必须先改本文件，避免两边各自维护互不一致的定义。
 */

import type {
  AUTH_BROADCAST_LOGIN,
  AUTH_BROADCAST_LOGOUT,
  AUTH_BROADCAST_SESSION,
} from './constant.ts'
import type { PresetModelId } from './preset-models.ts'

/** 三维向量，单位由具体语义决定（长度单位/角度）。 */
export interface Vec3 {
  x: number
  y: number
  z: number
}

/** 可编辑的基础网格类型。新增类型时必须同步几何体定义与前端工厂。 */
export type PrimitiveType =
  | 'box'
  | 'sphere'
  | 'cylinder'
  | 'plane'
  | 'cone'
  | 'torus'
  | 'capsule'
  | 'icosphere'
  | 'dodecahedron'
  | 'torusKnot'

export type SceneObjectType = PrimitiveType | 'importedMesh' | 'presetMesh'

export type GeometryParameterKey =
  | 'width'
  | 'height'
  | 'depth'
  | 'radius'
  | 'radiusTop'
  | 'radiusBottom'
  | 'tube'
  | 'radialSegments'
  | 'widthSegments'
  | 'heightSegments'
  | 'tubularSegments'
  | 'capSegments'
  | 'detail'
  | 'length'
  | 'p'
  | 'q'

/** 几何体参数按对象保存，旧项目缺少该字段时由前端补默认值。 */
export type GeometryParameters = Partial<Record<GeometryParameterKey, number>>

export interface GeometryParameterDefinition {
  key: GeometryParameterKey
  label: string
  defaultValue: number
  min: number
  max: number
  step: number
  precision: number
}

/** 对象的变换。旋转以**角度**存储，便于属性面板直接展示，渲染层再转弧度。 */
export interface Transform {
  position: Vec3
  rotation: Vec3
  scale: Vec3
}

/** 场景内的一个可编辑对象。 */
export interface SceneObject {
  id: string
  name: string
  type: SceneObjectType
  visible: boolean
  /** 十六进制颜色，形如 `#009b62`。 */
  color: string
  geometry?: GeometryParameters
  /** Server-side GLB asset ID for imported meshes. */
  assetId?: string
  /**
   * 导入模型在 GLB 节点树中的位置：从 `gltf.scene` 根节点起的子节点索引链，形如 `0/3/1`。
   * 有值时该对象只渲染对应网格（导入时按网格拆分）；缺省表示整个文件作为一个对象。
   */
  nodePath?: string
  /**
   * 内置预设模型的 ID，指向 `PRESET_MODELS` 中的一项。
   * 预设模型由前端静态托管，不占用项目上传资源，因此不使用 `assetId`。
   */
  presetId?: PresetModelId
  transform: Transform
  /** 所属组的 ID，指向 `Project.groups` 中的一项；缺省表示未分组。 */
  groupId?: string
  /** 旧快照里的组名，仅在缺少 `Project.groups` 时用于兼容读取。 */
  groupName?: string
}

/**
 * 场景中的组：独立变换节点。
 *
 * 组自身带变换，成员对象保存的是**相对组**的局部变换；
 * 组的可见性会同时作用于成员对象。允许没有成员的空组。
 */
export interface SceneGroup {
  id: string
  name: string
  visible: boolean
  transform: Transform
  /** 父组 ID，指向同场景中的另一个组；缺省表示位于场景根级。 */
  parentGroupId?: string
}

export type SceneAssetFormat = 'glb' | 'png' | 'jpeg'

export interface SceneAssetResponse {
  id: string
  format: SceneAssetFormat
  size: number
}

export type GenerationTaskStatus = 'failed'

export interface GenerationTaskResponse {
  id: string
  status: GenerationTaskStatus
  message: string
  createdAt: string
  sourceAssetIds: string[]
}

export interface CreateGenerationTaskInput {
  frontAssetId: string
  sideAssetId: string
  topAssetId: string
}

/** 相机状态，用于保存/恢复视角。 */
export interface CameraState {
  position: Vec3
  target: Vec3
}

/**
 * 场景可见性：
 * - `private` 只有所有者可见（默认）；
 * - `public` 出现在所有用户的场景库里，其他用户只能只读查看。
 */
export type ProjectVisibility = 'private' | 'public'

/**
 * 项目列表的查询范围：
 * - `own` 只返回当前用户创建的项目（首页「我的场景」）；
 * - `visible` 返回「公开的 + 自己的」项目（工作区项目库）；
 * - `public` 只返回公开项目，不区分归属（首页「资源库」）。
 */
export type ProjectListScope = 'own' | 'visible' | 'public'

/** 项目列表项（不含对象明细，避免列表接口传输大对象）。 */
export interface ProjectSummary {
  id: string
  name: string
  description: string
  objectCount: number
  visibility: ProjectVisibility
  /** 当前登录用户是否为该项目的所有者；非所有者进入只读查看页。 */
  ownedByMe: boolean
  createdAt: string
  updatedAt: string
}

/** 完整项目，`GET /api/v1/projects/:id` 的响应体。 */
export interface Project extends ProjectSummary {
  objects: SceneObject[]
  groups: SceneGroup[]
  camera: CameraState | null
}

/**
 * 统一响应外壳：成功与失败共用同一结构。
 *
 * data 承载业务数据；失败时承载错误上下文（字段明细与请求 ID）。
 * msg 是可直接展示的提示文案，code 是业务状态码。
 */
export interface ApiResponse<T> {
  data: T
  msg: string
  code: number
}

/** 分页元信息。 */
export interface ApiPageMeta {
  totalPage: number
  curPage: number
  pageSize: number
}

/** 分页数据体：当前页列表 + 分页信息。 */
export interface ApiPageData<T> {
  list: T[]
  page: ApiPageMeta
}

/** 分页响应外壳。 */
export type ApiPageResponse<T> = ApiResponse<ApiPageData<T>>

/** 分页项目列表的业务数据体（前端解包后直接使用）。 */
export type ProjectListData = ApiPageData<ProjectSummary>

/** 分页项目列表响应。 */
export type ProjectListResponse = ApiPageResponse<ProjectSummary>

/** 创建项目入参。所有字段由后端校验并填充默认值。 */
export interface CreateProjectInput {
  name: string
  description?: string
  objects?: SceneObject[]
  groups?: SceneGroup[]
  camera?: CameraState | null
  visibility?: ProjectVisibility
}

/** 更新项目入参，语义为“整体替换传入字段”。 */
export interface UpdateProjectInput {
  name?: string
  description?: string
  objects?: SceneObject[]
  groups?: SceneGroup[]
  camera?: CameraState | null
  visibility?: ProjectVisibility
}

/** 字段级校验错误明细。 */
export interface ApiErrorDetail {
  path: string
  message: string
}

/** 失败响应在 data 中承载的上下文。 */
export interface ApiErrorData {
  details?: ApiErrorDetail[]
  requestId?: string
}

/** 所有非 2xx 响应的统一结构：code 为 HTTP 状态码，msg 为可读提示。 */
export type ApiErrorBody = ApiResponse<ApiErrorData>

/** 健康检查响应。 */
export interface HealthResponse {
  status: 'ok' | 'degraded'
  version: string
  uptimeSeconds: number
  timestamp: string
  storage: 'ok' | 'error'
}

/** 登录后可向客户端公开的用户信息；不包含密码哈希或会话字段。 */
export interface AuthUser {
  id: string
  email: string
  createdAt: string
}

/** 注册和登录请求 DTO。 */
export interface AuthCredentials {
  email: string
  password: string
}

/**
 * 登录 / 注册 / 刷新成功的响应。
 *
 * `accessToken` 已包含 `Bearer ` 前缀，请求层直接作为 Authorization 头的值；
 * `expiresIn` 为 Access Token 剩余有效秒数，供前端安排静默刷新。
 */
export interface AuthTokenResponse {
  user: AuthUser
  accessToken: string
  expiresIn: number
}

/**
 * 多标签页登录态同步消息。
 *
 * `session` 只同步到期时间，供其它标签页重排刷新定时器，避免重复刷新；
 * 令牌本身不跨标签页传输。
 */
export type AuthBroadcastMessage =
  | { type: typeof AUTH_BROADCAST_LOGIN }
  | { type: typeof AUTH_BROADCAST_LOGOUT }
  | { type: typeof AUTH_BROADCAST_SESSION; expiresAt: number }

/** Access JWT 载荷；Refresh Token 额外带 `fid`，只在认证服务内部使用。 */
export interface AuthAccessTokenClaims {
  iss: string
  aud: string[]
  sub: string
  email: string
  typ: 'access'
  jti: string
  iat: number
  exp: number
}

/** JWKS 中的单个 RSA 公钥。 */
export interface AuthJwk {
  kty: 'RSA'
  kid: string
  use: 'sig'
  alg: 'RS256'
  n: string
  e: string
}

/** 公钥集合响应，供 api 与 monitor-api 验签。 */
export interface AuthJwksResponse {
  keys: AuthJwk[]
}
