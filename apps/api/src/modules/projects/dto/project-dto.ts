import { z } from 'zod'
import {
  COORDINATE_ABS_MAX,
  GROUP_NAME_MAX_LENGTH,
  HEX_COLOR_PATTERN,
  GEOMETRY_PARAMETERS_BY_TYPE,
  IMPORTED_NODE_PATH_MAX_LENGTH,
  IMPORTED_NODE_PATH_PATTERN,
  MAX_PAGE_SIZE,
  OBJECT_NAME_MAX_LENGTH,
  PRESET_MODEL_IDS,
  PRIMITIVE_TYPES,
  PROJECT_DESCRIPTION_MAX_LENGTH,
  PROJECT_LIST_SCOPES,
  PROJECT_NAME_MAX_LENGTH,
  PROJECT_VISIBILITIES,
  ROTATION_ABS_MAX,
  SCALE_MAX,
  SCALE_MIN,
  SCENE_MAX_GROUPS,
  SCENE_MAX_OBJECTS,
} from '@3d-studio/shared'
import type {
  GeometryParameterKey,
  PresetModelId,
  PrimitiveType,
  ProjectListScope,
  ProjectVisibility,
} from '@3d-studio/shared'

const primitiveTypeSchema = z.enum([...PRIMITIVE_TYPES] as [PrimitiveType, ...PrimitiveType[]], {
  message: '不支持的几何体类型',
})

/** 预设模型清单来自 shared，服务端只接受已登记的预设 ID。 */
const presetModelIdSchema = z.enum([...PRESET_MODEL_IDS] as [PresetModelId, ...PresetModelId[]], {
  message: '不支持的预设模型',
})

const coordinateSchema = z
  .number({ message: '坐标必须是数字' })
  .finite('坐标必须是有限数字')
  .min(-COORDINATE_ABS_MAX, `坐标不能小于 ${-COORDINATE_ABS_MAX}`)
  .max(COORDINATE_ABS_MAX, `坐标不能大于 ${COORDINATE_ABS_MAX}`)

const rotationValueSchema = z
  .number({ message: '旋转必须是数字' })
  .finite('旋转必须是有限数字')
  .min(-ROTATION_ABS_MAX, `旋转不能小于 ${-ROTATION_ABS_MAX}`)
  .max(ROTATION_ABS_MAX, `旋转不能大于 ${ROTATION_ABS_MAX}`)

const scaleValueSchema = z
  .number({ message: '缩放必须是数字' })
  .finite('缩放必须是有限数字')
  .min(SCALE_MIN, `缩放不能小于 ${SCALE_MIN}`)
  .max(SCALE_MAX, `缩放不能大于 ${SCALE_MAX}`)

const vec3Schema = z.strictObject({
  x: coordinateSchema,
  y: coordinateSchema,
  z: coordinateSchema,
})

const transformSchema = z.strictObject({
  position: vec3Schema,
  rotation: z.strictObject({
    x: rotationValueSchema,
    y: rotationValueSchema,
    z: rotationValueSchema,
  }),
  scale: z.strictObject({
    x: scaleValueSchema,
    y: scaleValueSchema,
    z: scaleValueSchema,
  }),
})

const geometryParameterSchema = z.strictObject({
  width: z.number().finite().min(0.05).max(100).optional(),
  height: z.number().finite().min(0.05).max(100).optional(),
  depth: z.number().finite().min(0.05).max(100).optional(),
  radius: z.number().finite().min(0.05).max(100).optional(),
  radiusTop: z.number().finite().min(0.05).max(100).optional(),
  radiusBottom: z.number().finite().min(0.05).max(100).optional(),
  tube: z.number().finite().min(0.05).max(100).optional(),
  radialSegments: z.number().int().min(3).max(64).optional(),
  widthSegments: z.number().int().min(3).max(64).optional(),
  heightSegments: z.number().int().min(2).max(64).optional(),
  tubularSegments: z.number().int().min(3).max(64).optional(),
  capSegments: z.number().int().min(1).max(64).optional(),
  detail: z.number().int().min(0).max(5).optional(),
  length: z.number().finite().min(0.05).max(100).optional(),
  p: z.number().int().min(1).max(10).optional(),
  q: z.number().int().min(1).max(10).optional(),
})

export const sceneObjectSchema = z
  .strictObject({
    id: z.uuid('对象 ID 必须是合法 UUID'),
    name: z
      .string({ message: '对象名称必须是字符串' })
      .trim()
      .min(1, '对象名称不能为空')
      .max(OBJECT_NAME_MAX_LENGTH, `对象名称不能超过 ${OBJECT_NAME_MAX_LENGTH} 个字符`),
    type: z.union([primitiveTypeSchema, z.literal('importedMesh'), z.literal('presetMesh')]),
    visible: z.boolean({ message: 'visible 必须是布尔值' }),
    color: z
      .string({ message: '颜色必须是字符串' })
      .regex(HEX_COLOR_PATTERN, '颜色必须是 #RRGGBB 格式'),
    geometry: geometryParameterSchema.optional(),
    assetId: z.uuid().optional(),
    nodePath: z
      .string({ message: '节点路径必须是字符串' })
      .min(1, '节点路径不能为空')
      .max(
        IMPORTED_NODE_PATH_MAX_LENGTH,
        `节点路径不能超过 ${IMPORTED_NODE_PATH_MAX_LENGTH} 个字符`,
      )
      .regex(IMPORTED_NODE_PATH_PATTERN, '节点路径必须是子节点索引链，例如 0/3/1')
      .optional(),
    presetId: presetModelIdSchema.optional(),
    groupId: z.string().trim().min(1).max(64).optional(),
    groupName: z.string().trim().min(1).max(OBJECT_NAME_MAX_LENGTH).optional(),
    transform: transformSchema,
  })
  .superRefine((object, context) => {
    if (object.type === 'presetMesh') {
      if (!object.presetId) {
        context.addIssue({
          code: 'custom',
          path: ['presetId'],
          message: '预设模型缺少预设 ID',
        })
      }
      if (object.assetId) {
        context.addIssue({
          code: 'custom',
          path: ['assetId'],
          message: '预设模型不能引用项目上传资源',
        })
      }
      if (object.geometry) {
        context.addIssue({
          code: 'custom',
          path: ['geometry'],
          message: '预设模型不能包含基础几何体参数',
        })
      }
      if (object.nodePath) {
        context.addIssue({
          code: 'custom',
          path: ['nodePath'],
          message: '预设模型不能包含导入模型节点路径',
        })
      }
      return
    }
    if (object.type === 'importedMesh') {
      if (!object.assetId) {
        context.addIssue({
          code: 'custom',
          path: ['assetId'],
          message: '导入模型缺少资源 ID',
        })
      }
      if (object.presetId) {
        context.addIssue({
          code: 'custom',
          path: ['presetId'],
          message: '导入模型不能包含预设 ID',
        })
      }
      if (object.geometry) {
        context.addIssue({
          code: 'custom',
          path: ['geometry'],
          message: '导入模型不能包含基础几何体参数',
        })
      }
      return
    }
    if (object.assetId) {
      context.addIssue({
        code: 'custom',
        path: ['assetId'],
        message: '基础几何体不能引用导入资源',
      })
    }
    if (object.nodePath) {
      context.addIssue({
        code: 'custom',
        path: ['nodePath'],
        message: '基础几何体不能包含导入模型节点路径',
      })
    }
    if (object.presetId) {
      context.addIssue({
        code: 'custom',
        path: ['presetId'],
        message: '基础几何体不能包含预设 ID',
      })
    }
    if (!Object.hasOwn(GEOMETRY_PARAMETERS_BY_TYPE, object.type)) {
      return
    }
    const supportedParameters = new Set(
      GEOMETRY_PARAMETERS_BY_TYPE[object.type].map((parameter) => parameter.key),
    )
    for (const key of Object.keys(object.geometry ?? {}) as GeometryParameterKey[]) {
      if (!supportedParameters.has(key)) {
        context.addIssue({
          code: 'custom',
          path: ['geometry', key],
          message: `该几何体不支持参数 ${key}`,
        })
      }
    }
  })

export const cameraSchema = z.strictObject({
  position: vec3Schema,
  target: vec3Schema,
})

/** 场景分组：独立变换节点，成员对象通过 `groupId` 引用，可嵌套 `parentGroupId`。 */
export const sceneGroupSchema = z.strictObject({
  id: z.uuid('组 ID 必须是合法 UUID'),
  name: z
    .string({ message: '组名称必须是字符串' })
    .trim()
    .min(1, '组名称不能为空')
    .max(GROUP_NAME_MAX_LENGTH, `组名称不能超过 ${GROUP_NAME_MAX_LENGTH} 个字符`),
  visible: z.boolean({ message: 'visible 必须是布尔值' }),
  transform: transformSchema,
  parentGroupId: z.uuid('父组 ID 必须是合法 UUID').optional(),
})

export const createProjectSchema = z.strictObject({
  name: z
    .string({ message: '项目名称必须是字符串' })
    .trim()
    .min(1, '项目名称不能为空')
    .max(PROJECT_NAME_MAX_LENGTH, `项目名称不能超过 ${PROJECT_NAME_MAX_LENGTH} 个字符`),
  description: z
    .string({ message: '项目描述必须是字符串' })
    .trim()
    .max(
      PROJECT_DESCRIPTION_MAX_LENGTH,
      `项目描述不能超过 ${PROJECT_DESCRIPTION_MAX_LENGTH} 个字符`,
    )
    .optional(),
  visibility: z
    .enum([...PROJECT_VISIBILITIES] as [ProjectVisibility, ...ProjectVisibility[]], {
      message: '可见性只能是 private 或 public',
    })
    .optional(),
  objects: z
    .array(sceneObjectSchema, { message: 'objects 必须是数组' })
    .max(SCENE_MAX_OBJECTS, `单个场景最多 ${SCENE_MAX_OBJECTS} 个对象`)
    .optional(),
  groups: z
    .array(sceneGroupSchema, { message: 'groups 必须是数组' })
    .max(SCENE_MAX_GROUPS, `单个场景最多 ${SCENE_MAX_GROUPS} 个组`)
    .optional(),
  camera: cameraSchema.nullable().optional(),
})

export const updateProjectSchema = createProjectSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, { message: '至少需要提供一个待更新字段' })

export const listProjectsQuerySchema = z.strictObject({
  limit: z.coerce
    .number({ message: 'limit 必须是数字' })
    .int('limit 必须是整数')
    .min(1, 'limit 最小为 1')
    .max(MAX_PAGE_SIZE, `limit 最大为 ${MAX_PAGE_SIZE}`)
    .optional(),
  offset: z.coerce
    .number({ message: 'offset 必须是数字' })
    .int('offset 必须是整数')
    .min(0, 'offset 不能为负数')
    .optional(),
  scope: z
    .enum([...PROJECT_LIST_SCOPES] as [ProjectListScope, ...ProjectListScope[]], {
      message: 'scope 只能是 own、visible 或 public',
    })
    .optional(),
})

export type CreateProjectDto = z.infer<typeof createProjectSchema>
export type UpdateProjectDto = z.infer<typeof updateProjectSchema>
export type ListProjectsQueryDto = z.infer<typeof listProjectsQuerySchema>
