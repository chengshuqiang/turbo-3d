import { SCALE_MAX, SCALE_MIN, COORDINATE_ABS_MAX, ROTATION_ABS_MAX } from '@3d-studio/shared'
import { withGeometryDefaults } from '@3d-studio/shared'
import type {
  GeometryParameters,
  PrimitiveType,
  SceneObject,
  Transform,
  Vec3,
} from '@3d-studio/shared'
import { NEW_OBJECT_SPACING_X } from '@/constant'
import type { TransformGroup } from '@/types'
import { clamp, cloneVec3, createVec3 } from '@/utils/vector'

/**
 * 新建对象的默认变换：立方体/球体/圆柱体落在网格平面上，平面贴合地面。
 * `index` 用于沿 X 轴错开摆放，避免新对象与已有对象完全重叠（否则会被完全遮挡）。
 */
export function createDefaultTransform(
  type: PrimitiveType,
  index = 0,
  parameters: GeometryParameters = withGeometryDefaults(type),
): Transform {
  const isGroundPlane = type === 'plane'
  const radius = parameters.radius ?? 0.5
  const tube = parameters.tube ?? 0
  const sittingHeight = {
    box: (parameters.height ?? 1) / 2,
    sphere: radius,
    cylinder: (parameters.height ?? 1) / 2,
    plane: 0,
    cone: (parameters.height ?? 1) / 2,
    torus: tube,
    capsule: (parameters.length ?? 0.8) / 2 + radius,
    icosphere: radius,
    dodecahedron: radius,
    torusKnot: radius + tube,
  }[type]
  return {
    position: createVec3(index * NEW_OBJECT_SPACING_X, isGroundPlane ? 0 : sittingHeight, 0),
    rotation: createVec3(0, 0, 0),
    scale: createVec3(1, 1, 1),
  }
}

/** 按分组把用户输入收敛到合法范围（缩放不允许 0 或负数）。 */
export function clampTransformValue(group: TransformGroup, value: number): number {
  if (group === 'scale') {
    return clamp(value, SCALE_MIN, SCALE_MAX)
  }
  if (group === 'rotation') {
    return clamp(value, -ROTATION_ABS_MAX, ROTATION_ABS_MAX)
  }
  return clamp(value, -COORDINATE_ABS_MAX, COORDINATE_ABS_MAX)
}

/** 收敛整套变换的每个分量；导入模型等外部数据写入场景前必须先过一遍。 */
export function clampSceneTransform(transform: Transform): Transform {
  const clampGroup = (group: TransformGroup, value: Vec3): Vec3 => ({
    x: clampTransformValue(group, value.x),
    y: clampTransformValue(group, value.y),
    z: clampTransformValue(group, value.z),
  })
  return {
    position: clampGroup('position', transform.position),
    rotation: clampGroup('rotation', transform.rotation),
    scale: clampGroup('scale', transform.scale),
  }
}

/** 深拷贝对象，避免载入项目后与接口返回值共享引用。 */
export function cloneSceneObject(object: SceneObject): SceneObject {
  return {
    ...object,
    ...(object.geometry ? { geometry: { ...object.geometry } } : {}),
    transform: {
      position: cloneVec3(object.transform.position),
      rotation: cloneVec3(object.transform.rotation),
      scale: cloneVec3(object.transform.scale),
    },
  }
}
