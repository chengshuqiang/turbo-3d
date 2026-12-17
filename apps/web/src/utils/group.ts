import { GROUP_MAX_DEPTH } from '@3d-studio/shared'
import type { SceneGroup, SceneObject, Transform, Vec3 } from '@3d-studio/shared'
import type { SceneNodeRef } from '@/types'
import { DEGREES_TO_RADIANS, RADIANS_TO_DEGREES, TRANSFORM_MATH_PRECISION } from '@/constant'
import { cloneVec3, createVec3, roundTo } from '@/utils/vector'

/**
 * 组与对象之间的纯变换数学。
 *
 * 约定与渲染层一致：`Transform` 是 **TRS**（位置 + 欧拉角 + 缩放），
 * 组的成员对象保存相对组的局部变换，世界变换 = 组变换 ∘ 局部变换。
 * 渲染层（Three.js）对父节点非均匀缩放 + 子节点旋转会产生剪切，
 * 而 TRS 无法表达剪切，因此合成时按分量缩放（组缩放为等比或未旋转时与渲染完全一致）。
 */

/** 单位四元数运算用的内部结构（列主序无关，仅服务本模块）。 */
interface Quat {
  x: number
  y: number
  z: number
  w: number
}

function roundValue(value: number): number {
  return roundTo(value, TRANSFORM_MATH_PRECISION)
}

function roundVec3(value: Vec3): Vec3 {
  return { x: roundValue(value.x), y: roundValue(value.y), z: roundValue(value.z) }
}

/** 欧拉角（角度，Three.js 默认 XYZ 顺序）转四元数。 */
function quatFromRotation(rotation: Vec3): Quat {
  const x = rotation.x * DEGREES_TO_RADIANS * 0.5
  const y = rotation.y * DEGREES_TO_RADIANS * 0.5
  const z = rotation.z * DEGREES_TO_RADIANS * 0.5
  const c1 = Math.cos(x)
  const c2 = Math.cos(y)
  const c3 = Math.cos(z)
  const s1 = Math.sin(x)
  const s2 = Math.sin(y)
  const s3 = Math.sin(z)
  return {
    x: s1 * c2 * c3 + c1 * s2 * s3,
    y: c1 * s2 * c3 - s1 * c2 * s3,
    z: c1 * c2 * s3 + s1 * s2 * c3,
    w: c1 * c2 * c3 - s1 * s2 * s3,
  }
}

/** 四元数转欧拉角（角度，XYZ 顺序），与 Three.js `Euler.setFromQuaternion` 对齐。 */
function rotationFromQuat(quaternion: Quat): Vec3 {
  const { x, y, z, w } = quaternion
  const m13 = 2 * (x * z + w * y)
  const toDegrees = (radians: number): number => roundValue(radians * RADIANS_TO_DEGREES)
  if (Math.abs(m13) < 0.9999999) {
    return {
      x: toDegrees(Math.atan2(2 * (w * x - y * z), 1 - 2 * (x * x + y * y))),
      y: toDegrees(Math.asin(Math.min(1, Math.max(-1, m13)))),
      z: toDegrees(Math.atan2(2 * (w * z - x * y), 1 - 2 * (y * y + z * z))),
    }
  }
  // 万向节锁：y 接近 ±90°，此时只能确定 x 与 z 的差值，约定 z = 0。
  return {
    x: toDegrees(Math.atan2(2 * (y * z + w * x), 1 - 2 * (x * x + z * z))),
    y: toDegrees(m13 > 0 ? 90 : -90),
    z: 0,
  }
}

function multiplyQuat(left: Quat, right: Quat): Quat {
  return {
    x: left.x * right.w + left.w * right.x + left.y * right.z - left.z * right.y,
    y: left.y * right.w + left.w * right.y + left.z * right.x - left.x * right.z,
    z: left.z * right.w + left.w * right.z + left.x * right.y - left.y * right.x,
    w: left.w * right.w - left.x * right.x - left.y * right.y - left.z * right.z,
  }
}

function invertQuat(quaternion: Quat): Quat {
  const lengthSquared =
    quaternion.x ** 2 + quaternion.y ** 2 + quaternion.z ** 2 + quaternion.w ** 2
  if (lengthSquared === 0) {
    return { x: 0, y: 0, z: 0, w: 1 }
  }
  return {
    x: -quaternion.x / lengthSquared,
    y: -quaternion.y / lengthSquared,
    z: -quaternion.z / lengthSquared,
    w: quaternion.w / lengthSquared,
  }
}

/** 用四元数旋转向量（Rodrigues 形式，不构造矩阵）。 */
function rotateVec3(quaternion: Quat, value: Vec3): Vec3 {
  const { x, y, z, w } = quaternion
  const crossX = y * value.z - z * value.y
  const crossY = z * value.x - x * value.z
  const crossZ = x * value.y - y * value.x
  const secondX = y * crossZ - z * crossY
  const secondY = z * crossX - x * crossZ
  const secondZ = x * crossY - y * crossX
  return {
    x: value.x + 2 * (w * crossX + secondX),
    y: value.y + 2 * (w * crossY + secondY),
    z: value.z + 2 * (w * crossZ + secondZ),
  }
}

function hasZeroScale(scale: Vec3): boolean {
  return scale.x === 0 || scale.y === 0 || scale.z === 0
}

/** 单位变换：位置归零、无旋转、缩放为 1。 */
export function createIdentityTransform(): Transform {
  return {
    position: createVec3(0, 0, 0),
    rotation: createVec3(0, 0, 0),
    scale: createVec3(1, 1, 1),
  }
}

/** 组合父子变换：子节点世界变换 = 父变换 ∘ 子局部变换。 */
export function composeTransform(parent: Transform, child: Transform): Transform {
  const scaledChild = {
    x: child.position.x * parent.scale.x,
    y: child.position.y * parent.scale.y,
    z: child.position.z * parent.scale.z,
  }
  const rotated = rotateVec3(quatFromRotation(parent.rotation), scaledChild)
  return {
    position: roundVec3({
      x: parent.position.x + rotated.x,
      y: parent.position.y + rotated.y,
      z: parent.position.z + rotated.z,
    }),
    rotation: rotationFromQuat(
      multiplyQuat(quatFromRotation(parent.rotation), quatFromRotation(child.rotation)),
    ),
    scale: {
      x: roundValue(parent.scale.x * child.scale.x),
      y: roundValue(parent.scale.y * child.scale.y),
      z: roundValue(parent.scale.z * child.scale.z),
    },
  }
}

/** 求逆变换：`composeTransform(transform, invertTransform(transform))` 为单位变换。 */
export function invertTransform(transform: Transform): Transform {
  const inverseScale = hasZeroScale(transform.scale)
    ? createVec3(1, 1, 1)
    : {
        x: 1 / transform.scale.x,
        y: 1 / transform.scale.y,
        z: 1 / transform.scale.z,
      }
  const inverseQuat = invertQuat(quatFromRotation(transform.rotation))
  const negatedPosition = rotateVec3(inverseQuat, {
    x: -transform.position.x,
    y: -transform.position.y,
    z: -transform.position.z,
  })
  return {
    position: roundVec3({
      x: negatedPosition.x * inverseScale.x,
      y: negatedPosition.y * inverseScale.y,
      z: negatedPosition.z * inverseScale.z,
    }),
    rotation: rotationFromQuat(inverseQuat),
    scale: {
      x: roundValue(inverseScale.x),
      y: roundValue(inverseScale.y),
      z: roundValue(inverseScale.z),
    },
  }
}

/** 把父坐标系下的世界变换转换为局部变换。 */
export function toLocalTransform(world: Transform, parent: Transform): Transform {
  return composeTransform(invertTransform(parent), world)
}

/** 把局部变换转换为父坐标系下的世界变换。 */
export function toWorldTransform(local: Transform, parent: Transform): Transform {
  return composeTransform(parent, local)
}

/** 求若干位置的中心点；空数组返回原点。 */
export function averagePosition(points: readonly Vec3[]): Vec3 {
  if (points.length === 0) {
    return createVec3(0, 0, 0)
  }
  const total = points.reduce(
    (sum, point) => ({ x: sum.x + point.x, y: sum.y + point.y, z: sum.z + point.z }),
    { x: 0, y: 0, z: 0 },
  )
  return roundVec3({
    x: total.x / points.length,
    y: total.y / points.length,
    z: total.z / points.length,
  })
}

/** 组的实际世界变换：沿 `parentGroupId` 链逐级合成，父组缺失或成环时截断。 */
export function getGroupWorldTransform(
  group: SceneGroup,
  groups: readonly SceneGroup[],
): Transform {
  const chain: SceneGroup[] = [group]
  const visited = new Set([group.id])
  let parentId = group.parentGroupId
  while (parentId !== undefined && !visited.has(parentId)) {
    const parent = groups.find((candidate) => candidate.id === parentId)
    if (!parent) {
      break
    }
    visited.add(parent.id)
    chain.push(parent)
    parentId = parent.parentGroupId
  }
  // 链首是最外层祖先，从内向外合成：祖先 ∘ ... ∘ 自身。
  return chain.reduceRight<Transform>(
    (world, item) => composeTransform(item.transform, world),
    createIdentityTransform(),
  )
}

/** 对象的实际世界变换：已分组时叠加所在组（含祖先组）的变换。 */
export function getObjectWorldTransform(
  object: SceneObject,
  groups: readonly SceneGroup[],
): Transform {
  const group = object.groupId
    ? groups.find((candidate) => candidate.id === object.groupId)
    : undefined
  return group
    ? toWorldTransform(object.transform, getGroupWorldTransform(group, groups))
    : object.transform
}

/** 组的层级深度（根级组为 1）；未知 ID 返回 0。 */
export function getGroupDepth(groups: readonly SceneGroup[], groupId: string): number {
  const visited = new Set<string>()
  let current: string | undefined = groupId
  let depth = 0
  while (current !== undefined && !visited.has(current)) {
    const group = groups.find((candidate) => candidate.id === current)
    if (!group) {
      break
    }
    visited.add(group.id)
    depth += 1
    current = group.parentGroupId
  }
  return depth
}

/** 组自身往下最深的层级数（叶子为 0），用于判断嵌套深度上限。 */
export function getGroupSubtreeHeight(groups: readonly SceneGroup[], groupId: string): number {
  const children = groups.filter((group) => group.parentGroupId === groupId)
  if (children.length === 0) {
    return 0
  }
  return 1 + Math.max(...children.map((child) => getGroupSubtreeHeight(groups, child.id)))
}

/** `groupId` 是否是 `ancestorId` 的后代（不含自身），用于阻止把组拖进自己的子树。 */
export function isDescendantGroup(
  groups: readonly SceneGroup[],
  groupId: string,
  ancestorId: string,
): boolean {
  const visited = new Set<string>()
  let parentId = groups.find((group) => group.id === groupId)?.parentGroupId
  while (parentId !== undefined && !visited.has(parentId)) {
    if (parentId === ancestorId) {
      return true
    }
    visited.add(parentId)
    parentId = groups.find((group) => group.id === parentId)?.parentGroupId
  }
  return false
}

/** 组能否嵌套到目标父组：不能放进自己或自己的后代，也不能超过嵌套层数上限。 */
export function canNestGroup(
  groups: readonly SceneGroup[],
  groupId: string,
  parentGroupId: string | null,
): boolean {
  if (parentGroupId === null) {
    return true
  }
  if (parentGroupId === groupId || isDescendantGroup(groups, parentGroupId, groupId)) {
    return false
  }
  const deepest = getGroupDepth(groups, parentGroupId) + getGroupSubtreeHeight(groups, groupId) + 1
  return deepest <= GROUP_MAX_DEPTH
}

/** 收集组自身与所有后代组的 ID，用于级联删除与内容统计。 */
export function collectGroupSubtreeIds(
  groups: readonly SceneGroup[],
  groupId: string,
): Set<string> {
  const subtree = new Set<string>([groupId])
  let changed = true
  while (changed) {
    changed = false
    for (const group of groups) {
      if (!subtree.has(group.id) && group.parentGroupId && subtree.has(group.parentGroupId)) {
        subtree.add(group.id)
        changed = true
      }
    }
  }
  return subtree
}

/** 统计组里会被级联删除的内容：子组数量与成员对象数量（含所有嵌套层级）。 */
export function countGroupContents(
  groups: readonly SceneGroup[],
  objects: readonly SceneObject[],
  groupId: string,
): { groupCount: number; objectCount: number } {
  const subtree = collectGroupSubtreeIds(groups, groupId)
  const objectCount = objects.filter(
    (object) => object.groupId !== undefined && subtree.has(object.groupId),
  ).length
  return { groupCount: subtree.size - 1, objectCount }
}

/** 节点当前的父组 ID：对象看 `groupId`，组看 `parentGroupId`；根级返回 null。 */
export function getNodeParentGroupId(
  node: SceneNodeRef,
  groups: readonly SceneGroup[],
  objects: readonly SceneObject[],
): string | null {
  if (node.kind === 'object') {
    return objects.find((object) => object.id === node.id)?.groupId ?? null
  }
  return groups.find((group) => group.id === node.id)?.parentGroupId ?? null
}

/**
 * 批量移动前剔除“祖先组也在同一批里”的节点：
 * 移动祖先组会自动带上后代，重复处理会把变换换算两遍。
 */
export function pruneNestedNodes(
  nodes: readonly SceneNodeRef[],
  groups: readonly SceneGroup[],
  objects: readonly SceneObject[],
): SceneNodeRef[] {
  const movingGroupIds = new Set(
    nodes.filter((node) => node.kind === 'group').map((node) => node.id),
  )
  const seen = new Set<string>()
  return nodes.filter((node) => {
    const key = `${node.kind}:${node.id}`
    if (seen.has(key)) {
      return false
    }
    seen.add(key)
    const visited = new Set<string>()
    let parentId = getNodeParentGroupId(node, groups, objects)
    while (parentId !== null && !visited.has(parentId)) {
      if (movingGroupIds.has(parentId)) {
        return false
      }
      visited.add(parentId)
      parentId = groups.find((group) => group.id === parentId)?.parentGroupId ?? null
    }
    return true
  })
}

/** 深拷贝组，避免载入项目后与接口返回值共享引用。 */
export function cloneSceneGroup(group: SceneGroup): SceneGroup {
  return {
    ...group,
    transform: {
      position: cloneVec3(group.transform.position),
      rotation: cloneVec3(group.transform.rotation),
      scale: cloneVec3(group.transform.scale),
    },
  }
}

/** 去掉可选字段 `parentGroupId`，让组回到根级。 */
function detachGroupFromParent(group: SceneGroup): SceneGroup {
  const { parentGroupId: _invalidParentGroupId, ...rest } = group
  return rest
}

/**
 * 让场景自洽：去掉指向不存在组的 `groupId`（旧快照只写过 `groupName`），
 * 丢弃重复 ID 的组，并把悬空或成环的 `parentGroupId` 断开，
 * 避免层级渲染与变换合成因脏数据无限递归。
 */
export function normalizeSceneGroups(
  objects: readonly SceneObject[],
  groups: readonly SceneGroup[],
): { objects: SceneObject[]; groups: SceneGroup[] } {
  const seen = new Set<string>()
  const dedupedGroups = groups.filter((group) => {
    if (seen.has(group.id)) {
      return false
    }
    seen.add(group.id)
    return true
  })
  const validGroups = dedupedGroups.map((group) => {
    if (group.parentGroupId === undefined) {
      return group
    }
    const visited = new Set([group.id])
    let parentId: string | undefined = group.parentGroupId
    while (parentId !== undefined) {
      if (visited.has(parentId)) {
        return detachGroupFromParent(group)
      }
      visited.add(parentId)
      const parent = dedupedGroups.find((candidate) => candidate.id === parentId)
      if (!parent) {
        return detachGroupFromParent(group)
      }
      parentId = parent.parentGroupId
    }
    return group
  })
  const nextObjects = objects.map((object) => {
    if (object.groupId === undefined || seen.has(object.groupId)) {
      return object
    }
    const { groupId: _danglingGroupId, ...rest } = object
    return rest
  })
  return { objects: nextObjects, groups: validGroups }
}
