import { describe, expect, it } from 'vitest'
import type { SceneGroup, SceneObject, Transform } from '@3d-studio/shared'
import {
  averagePosition,
  canNestGroup,
  collectGroupSubtreeIds,
  composeTransform,
  countGroupContents,
  createIdentityTransform,
  getGroupDepth,
  getGroupSubtreeHeight,
  getGroupWorldTransform,
  getNodeParentGroupId,
  getObjectWorldTransform,
  invertTransform,
  isDescendantGroup,
  normalizeSceneGroups,
  pruneNestedNodes,
  toLocalTransform,
  toWorldTransform,
} from '@/utils/group'

const PRECISION = 4

function expectTransformClose(actual: Transform, expected: Transform): void {
  for (const key of ['position', 'rotation', 'scale'] as const) {
    for (const axis of ['x', 'y', 'z'] as const) {
      expect(actual[key][axis], `${key}.${axis}`).toBeCloseTo(expected[key][axis], PRECISION)
    }
  }
}

function createTransform(
  position = { x: 0, y: 0, z: 0 },
  rotation = { x: 0, y: 0, z: 0 },
  scale = { x: 1, y: 1, z: 1 },
): Transform {
  return { position, rotation, scale }
}

function createGroup(overrides: Partial<SceneGroup> = {}): SceneGroup {
  return {
    id: 'group-1',
    name: '组 1',
    visible: true,
    transform: createIdentityTransform(),
    ...overrides,
  }
}

function createObject(overrides: Partial<SceneObject> = {}): SceneObject {
  return {
    id: 'object-1',
    name: '立方体 1',
    type: 'box',
    visible: true,
    color: '#009b62',
    transform: createIdentityTransform(),
    ...overrides,
  }
}

describe('group transform math', () => {
  it('单位变换就是原点、无旋转、缩放为 1', () => {
    expect(createIdentityTransform()).toEqual({
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
  })

  it('合成时把子位置按父的旋转与缩放折算到世界空间', () => {
    const parent = createTransform(
      { x: 2, y: 0, z: 0 },
      { x: 0, y: 90, z: 0 },
      { x: 2, y: 2, z: 2 },
    )
    const child = createTransform({ x: 1, y: 0, z: 0 })

    const world = composeTransform(parent, child)

    // 局部 (1,0,0) 先放大 2 倍成 (2,0,0)，再绕 Y 轴 +90° 转到 -Z 方向。
    expect(world.position.x).toBeCloseTo(2, PRECISION)
    expect(world.position.y).toBeCloseTo(0, PRECISION)
    expect(world.position.z).toBeCloseTo(-2, PRECISION)
    expect(world.scale).toEqual({ x: 2, y: 2, z: 2 })
  })

  it('变换与其逆变换合成为单位变换', () => {
    const transform = createTransform(
      { x: 3, y: -2, z: 1 },
      { x: 15, y: 40, z: -70 },
      { x: 2, y: 2, z: 2 },
    )

    expectTransformClose(
      composeTransform(transform, invertTransform(transform)),
      createIdentityTransform(),
    )
    expectTransformClose(
      composeTransform(invertTransform(transform), transform),
      createIdentityTransform(),
    )
  })

  it('世界变换与局部变换可以无损往返', () => {
    const parent = createTransform(
      { x: -1, y: 2, z: 3 },
      { x: 0, y: 30, z: 10 },
      { x: 2, y: 2, z: 2 },
    )
    const local = createTransform({ x: 0.5, y: 1, z: -2 }, { x: 5, y: 0, z: 0 })

    const roundTrip = toLocalTransform(toWorldTransform(local, parent), parent)

    expectTransformClose(roundTrip, local)
  })

  it('平均位置用于确定新建组的原点', () => {
    expect(
      averagePosition([
        { x: 0, y: 0, z: 0 },
        { x: 2, y: 4, z: 2 },
      ]),
    ).toEqual({ x: 1, y: 2, z: 1 })
    expect(averagePosition([])).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('已分组的对象按组变换计算世界位置', () => {
    const group = createGroup({ transform: createTransform({ x: 10, y: 0, z: 0 }) })
    const object = createObject({
      groupId: group.id,
      transform: createTransform({ x: 1, y: 0, z: 0 }),
    })

    expect(getObjectWorldTransform(object, [group]).position).toEqual({ x: 11, y: 0, z: 0 })
    expect(getObjectWorldTransform(createObject(), [group]).position).toEqual({ x: 0, y: 0, z: 0 })
  })

  it('归一化场景时丢弃悬空组引用与重复组', () => {
    const group = createGroup()
    const result = normalizeSceneGroups(
      [createObject({ id: 'a', groupId: group.id }), createObject({ id: 'b', groupId: 'missing' })],
      [group, { ...group, name: '重复组' }],
    )

    expect(result.groups).toHaveLength(1)
    expect(result.objects[0]?.groupId).toBe(group.id)
    expect(result.objects[1]?.groupId).toBeUndefined()
  })

  it('嵌套组的对象世界变换叠加全部祖先组', () => {
    const outer = createGroup({ id: 'outer', transform: createTransform({ x: 10, y: 0, z: 0 }) })
    const inner = createGroup({
      id: 'inner',
      parentGroupId: outer.id,
      transform: createTransform({ x: 2, y: 0, z: 0 }),
    })
    const object = createObject({
      groupId: inner.id,
      transform: createTransform({ x: 1, y: 0, z: 0 }),
    })

    expect(getGroupWorldTransform(inner, [outer, inner]).position.x).toBe(12)
    expect(getObjectWorldTransform(object, [outer, inner]).position.x).toBe(13)
  })

  it('深度与后代判定用于阻止非法嵌套', () => {
    const root = createGroup({ id: 'root' })
    const middle = createGroup({ id: 'middle', parentGroupId: root.id })
    const leaf = createGroup({ id: 'leaf', parentGroupId: middle.id })
    const groups = [root, middle, leaf]

    expect(getGroupDepth(groups, leaf.id)).toBe(3)
    expect(getGroupSubtreeHeight(groups, root.id)).toBe(2)
    expect(isDescendantGroup(groups, leaf.id, root.id)).toBe(true)
    expect(isDescendantGroup(groups, root.id, leaf.id)).toBe(false)
  })

  it('归一化场景时断开悬空与成环的父组引用', () => {
    const orphan = createGroup({ id: 'orphan', parentGroupId: 'missing' })
    const first = createGroup({ id: 'a', parentGroupId: 'b' })
    const second = createGroup({ id: 'b', parentGroupId: 'a' })

    expect(normalizeSceneGroups([], [orphan]).groups[0]?.parentGroupId).toBeUndefined()
    const result = normalizeSceneGroups([], [first, second])
    expect(result.groups.every((group) => group.parentGroupId === undefined)).toBe(true)
  })

  it('批量移动会剔除祖先组已覆盖的节点', () => {
    const outer = createGroup({ id: 'outer' })
    const inner = createGroup({ id: 'inner', parentGroupId: outer.id })
    const object = createObject({ id: 'object', groupId: inner.id })
    const groups = [outer, inner]
    const objects = [object]

    const nodes = pruneNestedNodes(
      [
        { kind: 'group', id: outer.id },
        { kind: 'group', id: inner.id },
        { kind: 'object', id: object.id },
        { kind: 'group', id: outer.id },
      ],
      groups,
      objects,
    )

    expect(nodes).toEqual([{ kind: 'group', id: outer.id }])
    expect(getNodeParentGroupId({ kind: 'object', id: object.id }, groups, objects)).toBe(inner.id)
    expect(getNodeParentGroupId({ kind: 'group', id: outer.id }, groups, objects)).toBeNull()
  })

  it('组嵌套校验阻止自身、后代与超深嵌套', () => {
    const root = createGroup({ id: 'root' })
    const child = createGroup({ id: 'child', parentGroupId: root.id })
    const groups = [root, child]

    expect(canNestGroup(groups, root.id, null)).toBe(true)
    expect(canNestGroup(groups, child.id, root.id)).toBe(true)
    expect(canNestGroup(groups, root.id, root.id)).toBe(false)
    expect(canNestGroup(groups, root.id, child.id)).toBe(false)
  })

  it('统计级联删除时会移除的子组与成员对象数量', () => {
    const outer = createGroup({ id: 'outer' })
    const inner = createGroup({ id: 'inner', parentGroupId: outer.id })
    const outerObject = createObject({ id: 'outer-object', groupId: outer.id })
    const innerObject = createObject({ id: 'inner-object', groupId: inner.id })
    const rootObject = createObject({ id: 'root-object' })

    expect(collectGroupSubtreeIds([outer, inner], outer.id)).toEqual(new Set(['outer', 'inner']))
    expect(
      countGroupContents([outer, inner], [outerObject, innerObject, rootObject], outer.id),
    ).toEqual({ groupCount: 1, objectCount: 2 })
  })
})
