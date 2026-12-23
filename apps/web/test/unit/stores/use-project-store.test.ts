import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_OBJECT_COLOR, SCALE_MIN, SCENE_MAX_OBJECTS } from '@3d-studio/shared'
import type { CameraState, Project } from '@3d-studio/shared'
import { useProjectStore } from '@/stores/use-project-store'
import { getGroupWorldTransform, getObjectWorldTransform } from '@/utils/group'
import {
  CAMERA_DEFAULT_POSITION,
  CAMERA_DEFAULT_TARGET,
  DEFAULT_PROJECT_NAME,
  OBJECT_DUPLICATE_OFFSET_X,
  SCENE_HISTORY_LIMIT,
} from '@/constant'

function createProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
    name: '测试项目',
    description: '描述',
    objectCount: 1,
    visibility: 'private',
    ownedByMe: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    camera: { position: { x: 1, y: 2, z: 3 }, target: { x: 0, y: 0, z: 0 } },
    groups: [],
    objects: [
      {
        id: 'object-1',
        name: '立方体 1',
        type: 'box',
        visible: true,
        color: '#111111',
        transform: {
          position: { x: 0, y: 0.5, z: 0 },
          rotation: { x: 0, y: 0, z: 0 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
    ...overrides,
  }
}

describe('useProjectStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('新增对象自动命名、选中并标记为未保存', () => {
    const store = useProjectStore()
    const first = store.addObject('box')
    const second = store.addObject('box')

    expect(first?.name).toBe('立方体 1')
    expect(second?.name).toBe('立方体 2')
    expect(store.objectCount).toBe(2)
    expect(store.selectedId).toBe(second?.id)
    expect(store.isDirty).toBe(true)
    expect(first?.color).toBe(DEFAULT_OBJECT_COLOR)
    expect(first?.geometry?.width).toBe(1)
  })

  it('only adds an imported mesh to a saved project and tracks its asset reference', () => {
    const store = useProjectStore()
    expect(store.addImportedMesh(crypto.randomUUID(), '模型')).toBeNull()
    store.loadProject(createProject())

    const assetId = crypto.randomUUID()
    const imported = store.addImportedMesh(assetId, '车身.glb')

    expect(imported).toMatchObject({
      type: 'importedMesh',
      assetId,
      name: '车身.glb',
      visible: true,
    })
    expect(imported?.geometry).toBeUndefined()
    expect(store.selectedId).toBe(imported?.id)
    expect(store.isDirty).toBe(true)
  })

  it('adds a preset model without a saved project and keeps its preset reference', () => {
    const store = useProjectStore()

    const first = store.addPresetObject('opera-stage-roof')
    const second = store.addPresetObject('opera-stage-roof')

    expect(first).toMatchObject({
      type: 'presetMesh',
      presetId: 'opera-stage-roof',
      name: '戏台·屋顶',
      visible: true,
    })
    expect(first?.assetId).toBeUndefined()
    expect(first?.geometry).toBeUndefined()
    expect(first?.transform.position).toEqual({ x: 0, y: 0, z: 0 })
    expect(second?.name).toBe('戏台·屋顶 2')
    expect(store.selectedId).toBe(second?.id)
    expect(store.isDirty).toBe(true)
  })

  it('复制选中对象时深拷贝模型数据、错开位置并选中新对象', () => {
    const store = useProjectStore()
    const original = store.addObject('box')
    if (!original) {
      throw new Error('对象创建失败')
    }
    store.setGeometryParameter(original.id, 'width', 2)
    store.setObjectColor(original.id, '#123456')
    store.setObjectVisible(original.id, false)
    store.selectObject(original.id)

    const duplicate = store.duplicateSelectedObject()

    expect(duplicate).toMatchObject({
      name: '立方体 1 副本',
      type: 'box',
      visible: true,
      color: '#123456',
      geometry: { width: 2 },
    })
    expect(duplicate?.id).not.toBe(original.id)
    expect(duplicate?.transform.position.x).toBe(
      original.transform.position.x + OBJECT_DUPLICATE_OFFSET_X,
    )
    expect(duplicate?.geometry).not.toBe(original.geometry)
    expect(store.selectedId).toBe(duplicate?.id)
    expect(store.isDirty).toBe(true)
  })

  it('复制时生成不冲突的副本名称，并遵守对象数量上限', () => {
    const store = useProjectStore()
    const original = store.addObject('sphere')
    if (!original) {
      throw new Error('对象创建失败')
    }

    const firstCopy = store.duplicateSelectedObject()
    store.selectObject(original.id)
    const secondCopy = store.duplicateSelectedObject()

    expect(firstCopy?.name).toBe('球体 1 副本')
    expect(secondCopy?.name).toBe('球体 1 副本 2')

    for (let index = store.objectCount; index < SCENE_MAX_OBJECTS; index += 1) {
      store.addObject('box')
    }
    expect(store.duplicateSelectedObject()).toBeNull()
  })

  it('参数编辑受网格定义限制并标记项目未保存', () => {
    const store = useProjectStore()
    const cone = store.addObject('cone')
    if (!cone) {
      throw new Error('对象创建失败')
    }

    store.setGeometryParameter(cone.id, 'radius', 0.8)
    store.setGeometryParameter(cone.id, 'radialSegments', 100)
    store.setGeometryParameter(cone.id, 'tube', 0.3)

    expect(store.objects[0]?.geometry?.radius).toBe(0.8)
    expect(store.objects[0]?.geometry?.radialSegments).toBe(64)
    expect(store.objects[0]?.geometry?.tube).toBeUndefined()
    expect(store.isDirty).toBe(true)
  })

  it('视口 Gizmo 回传的变换会被收敛到 API 合法范围', () => {
    const store = useProjectStore()
    const object = store.addObject('box')
    if (!object) {
      throw new Error('对象创建失败')
    }

    store.setObjectTransform(object.id, {
      position: { x: 1, y: 2, z: 3 },
      rotation: { x: 0, y: 0, z: 7200 },
      scale: { x: 0, y: 2, z: 3 },
    })

    expect(store.objects[0]?.transform.rotation.z).toBe(3600)
    expect(store.objects[0]?.transform.scale.x).toBe(SCALE_MIN)
    expect(store.isDirty).toBe(true)
  })

  it('达到对象上限后不再新增', () => {
    const store = useProjectStore()
    for (let index = 0; index < SCENE_MAX_OBJECTS; index += 1) {
      store.addObject('sphere')
    }
    expect(store.objectCount).toBe(SCENE_MAX_OBJECTS)
    expect(store.canAddObject).toBe(false)
    expect(store.addObject('sphere')).toBeNull()
  })

  it('重命名忽略空白输入', () => {
    const store = useProjectStore()
    const object = store.addObject('cylinder')
    if (!object) {
      throw new Error('对象创建失败')
    }
    store.renameObject(object.id, '   ')
    expect(store.objects[0]?.name).toBe('圆柱体 1')
    store.renameObject(object.id, '  主体  ')
    expect(store.objects[0]?.name).toBe('主体')
  })

  it('切换可见性与颜色', () => {
    const store = useProjectStore()
    const object = store.addObject('plane')
    if (!object) {
      throw new Error('对象创建失败')
    }
    store.toggleObjectVisible(object.id)
    expect(store.objects[0]?.visible).toBe(false)
    store.setObjectColor(object.id, '#123456')
    expect(store.objects[0]?.color).toBe('#123456')
  })

  it('变换写入前收敛缩放区间', () => {
    const store = useProjectStore()
    const object = store.addObject('box')
    if (!object) {
      throw new Error('对象创建失败')
    }
    store.updateTransformAxis(object.id, 'scale', 'x', 0)
    expect(store.objects[0]?.transform.scale.x).toBe(SCALE_MIN)
    store.updateTransformAxis(object.id, 'position', 'y', 3.5)
    expect(store.objects[0]?.transform.position.y).toBe(3.5)
  })

  it('删除对象时清空选中状态', () => {
    const store = useProjectStore()
    const object = store.addObject('box')
    if (!object) {
      throw new Error('对象创建失败')
    }
    store.removeObject(object.id)
    expect(store.objectCount).toBe(0)
    expect(store.selectedId).toBeNull()
    expect(store.selectedObject).toBeNull()
  })

  it('载入项目后重置脏标记并深拷贝对象', () => {
    const store = useProjectStore()
    const project = createProject({
      objects: [{ ...createProject().objects[0]!, geometry: { width: 2 } }],
    })
    store.loadProject(project)

    expect(store.projectId).toBe('project-1')
    expect(store.projectName).toBe('测试项目')
    expect(store.objectCount).toBe(1)
    expect(store.isDirty).toBe(false)
    expect(store.selectedId).toBeNull()
    expect(store.lastSavedAt).toBe('2026-01-02T00:00:00.000Z')
    expect(store.objects[0]).not.toBe(project.objects[0])
    expect(store.objects[0]?.geometry).not.toBe(project.objects[0]?.geometry)
  })

  it('保存成功后同步 ID 与时间戳', () => {
    const store = useProjectStore()
    store.loadProject(createProject())
    store.markSaved(createProject({ name: '已保存', updatedAt: '2026-02-02T08:00:00.000Z' }))

    expect(store.projectName).toBe('已保存')
    expect(store.isDirty).toBe(false)
    expect(store.lastSavedAt).toBe('2026-02-02T08:00:00.000Z')
  })

  it('新建场景清空全部状态', () => {
    const store = useProjectStore()
    store.loadProject(createProject())
    store.resetScene()

    expect(store.projectId).toBeNull()
    expect(store.projectName).toBe(DEFAULT_PROJECT_NAME)
    expect(store.objectCount).toBe(0)
    expect(store.isDirty).toBe(false)
    expect(store.camera).toBeNull()
  })

  it('修改项目名称会标记未保存', () => {
    const store = useProjectStore()
    store.loadProject(createProject())
    store.setProjectName('新场景名')

    expect(store.projectName).toBe('新场景名')
    expect(store.isDirty).toBe(true)
  })

  it('保存成功后同步相机基准，避免保存后立刻重新变脏', () => {
    const store = useProjectStore()
    store.markSaved(createProject())

    expect(store.camera).toEqual(createProject().camera)
    store.setCameraState(createProject().camera as CameraState)

    expect(store.isDirty).toBe(false)
  })

  it('相机变化写入状态并标记未保存', () => {
    const store = useProjectStore()
    store.loadProject(createProject())
    const nextCamera = {
      position: { x: 9, y: 8, z: 7 },
      target: { x: 1, y: 1, z: 1 },
    }
    store.setCameraState(nextCamera)

    expect(store.camera).toEqual(nextCamera)
    expect(store.isDirty).toBe(true)
  })

  it('初始化上报的默认视角不会标记未保存', () => {
    const store = useProjectStore()
    // OrbitControls 初始化时按球坐标回算，位置带有浮点长尾
    store.setCameraState({
      position: { x: CAMERA_DEFAULT_POSITION.x + 1e-15, y: CAMERA_DEFAULT_POSITION.y, z: 9 },
      target: { ...CAMERA_DEFAULT_TARGET },
    })

    expect(store.camera).toBeNull()
    expect(store.isDirty).toBe(false)
  })

  it('相机位置被收敛到固定精度后落库', () => {
    const store = useProjectStore()
    store.setCameraState({
      position: { x: 7.0005, y: 6, z: 9 },
      target: { ...CAMERA_DEFAULT_TARGET },
    })

    expect(store.camera?.position.x).toBe(7.001)
    expect(store.isDirty).toBe(true)
  })

  it('新建空组并选中组', () => {
    const store = useProjectStore()
    const group = store.addGroup()

    expect(group?.name).toBe('组 1')
    expect(group?.transform.position).toEqual({ x: 0, y: 0, z: 0 })
    expect(store.groups).toHaveLength(1)
    expect(store.selectedGroupId).toBe(group?.id)
    expect(store.selection).toEqual({ kind: 'group', id: group?.id })
    expect(store.isDirty).toBe(true)
  })

  it('多选对象后合入一个组，成员保持世界位置不变', () => {
    const store = useProjectStore()
    const first = store.addObject('box')
    const second = store.addObject('box')
    if (!first || !second) {
      throw new Error('对象创建失败')
    }
    store.setObjectTransform(first.id, {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    store.setObjectTransform(second.id, {
      position: { x: 2, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    store.selectObject(first.id)
    store.toggleNodeSelection({ kind: 'object', id: second.id })
    expect(store.canGroupSelection).toBe(true)

    const group = store.groupSelectedObjects()

    expect(group?.transform.position).toEqual({ x: 1, y: 0, z: 0 })
    expect(store.objects.map((object) => object.groupId)).toEqual([group?.id, group?.id])
    expect(store.objects[0]?.transform.position.x).toBe(-1)
    expect(store.objects[1]?.transform.position.x).toBe(1)
    expect(store.selectedGroupId).toBe(group?.id)
    expect(store.isDirty).toBe(true)
  })

  it('解散组时把成员换算回世界坐标并移除组', () => {
    const store = useProjectStore()
    const object = store.addObject('box')
    if (!object) {
      throw new Error('对象创建失败')
    }
    store.setObjectTransform(object.id, {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    store.selectObject(object.id)
    const group = store.groupSelectedObjects()
    if (!group) {
      throw new Error('建组失败')
    }
    store.setGroupTransform(group.id, {
      position: { x: 5, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    expect(store.objects[0]?.transform.position.x).toBe(0)

    store.ungroup()

    expect(store.groups).toHaveLength(0)
    expect(store.selectedGroupId).toBeNull()
    expect(store.objects[0]?.groupId).toBeUndefined()
    expect(store.objects[0]?.transform.position.x).toBe(5)
    expect(store.isDirty).toBe(true)
  })

  it('组的选择与对象多选互斥', () => {
    const store = useProjectStore()
    const object = store.addObject('box')
    const group = store.addGroup()
    if (!object || !group) {
      throw new Error('创建失败')
    }

    store.selectObject(object.id)
    expect(store.selectedGroupId).toBeNull()
    expect(store.selectedObjectIds).toEqual([object.id])

    store.selectGroup(group.id)
    expect(store.selectedObjectIds).toEqual([])
    expect(store.selectedId).toBeNull()
  })

  it('载入项目时丢弃指向不存在组的对象引用', () => {
    const store = useProjectStore()
    const project = createProject()
    store.loadProject({
      ...project,
      objects: [{ ...project.objects[0]!, groupId: 'missing-group' }],
      groups: [],
    })

    expect(store.objects[0]?.groupId).toBeUndefined()
    expect(store.isDirty).toBe(false)
  })

  it('选中组时新增对象落在该组内，世界位置保持不变', () => {
    const store = useProjectStore()
    const group = store.addGroup()
    if (!group) {
      throw new Error('建组失败')
    }
    store.setGroupTransform(group.id, {
      position: { x: 10, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    store.selectGroup(group.id)

    const object = store.addObject('box')
    if (!object) {
      throw new Error('对象创建失败')
    }

    expect(object.groupId).toBe(group.id)
    // 组保持选中，连续添加都会进入同一个组
    expect(store.selectedGroupId).toBe(group.id)
    expect(store.selectedObjectIds).toEqual([])
    expect(object.transform.position.x).toBeCloseTo(-10, 4)
    expect(getObjectWorldTransform(store.objects[0]!, store.groups).position.x).toBeCloseTo(0, 4)
  })

  it('把对象拖进组再拖回根级，世界位置始终不变', () => {
    const store = useProjectStore()
    const object = store.addObject('box')
    const group = store.addGroup()
    if (!object || !group) {
      throw new Error('创建失败')
    }
    store.setGroupTransform(group.id, {
      position: { x: 4, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })

    expect(store.moveNodesToGroup([{ kind: 'object', id: object.id }], group.id)).toBe(true)
    expect(store.objects[0]?.groupId).toBe(group.id)
    expect(getObjectWorldTransform(store.objects[0]!, store.groups).position.x).toBeCloseTo(0, 4)

    expect(store.moveNodesToGroup([{ kind: 'object', id: object.id }], null)).toBe(true)
    expect(store.objects[0]?.groupId).toBeUndefined()
    expect(store.objects[0]?.transform.position.x).toBeCloseTo(0, 4)
  })

  it('组可以嵌套，但不能拖进自己的后代', () => {
    const store = useProjectStore()
    const outer = store.addGroup()
    const inner = store.addGroup()
    if (!outer || !inner) {
      throw new Error('建组失败')
    }
    store.setGroupTransform(outer.id, {
      position: { x: 6, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })

    expect(store.moveNodesToGroup([{ kind: 'group', id: inner.id }], outer.id)).toBe(true)
    expect(store.groups.find((group) => group.id === inner.id)?.parentGroupId).toBe(outer.id)
    expect(getGroupWorldTransform(store.groups[1]!, store.groups).position.x).toBeCloseTo(0, 4)

    expect(store.moveNodesToGroup([{ kind: 'group', id: outer.id }], inner.id)).toBe(false)
    expect(store.groups.find((group) => group.id === outer.id)?.parentGroupId).toBeUndefined()
  })

  it('解散嵌套组时子组与成员回到父组并保持世界位置', () => {
    const store = useProjectStore()
    const outer = store.addGroup()
    const inner = store.addGroup()
    if (!outer || !inner) {
      throw new Error('建组失败')
    }
    store.setGroupTransform(outer.id, {
      position: { x: 5, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    store.moveNodesToGroup([{ kind: 'group', id: inner.id }], outer.id)
    store.selectGroup(inner.id)
    const object = store.addObject('box')
    if (!object) {
      throw new Error('对象创建失败')
    }

    store.ungroup(inner.id)

    expect(store.groups.some((group) => group.id === inner.id)).toBe(false)
    expect(store.objects[0]?.groupId).toBe(outer.id)
    expect(getObjectWorldTransform(store.objects[0]!, store.groups).position.x).toBeCloseTo(0, 4)
  })

  it('多选对象与组后可整批拖入目标组，世界位置保持不变', () => {
    const store = useProjectStore()
    const object = store.addObject('box')
    const movingGroup = store.addGroup()
    const target = store.addGroup()
    if (!object || !movingGroup || !target) {
      throw new Error('创建失败')
    }
    store.setGroupTransform(movingGroup.id, {
      position: { x: 3, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    store.setGroupTransform(target.id, {
      position: { x: 8, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })

    expect(
      store.moveNodesToGroup(
        [
          { kind: 'object', id: object.id },
          { kind: 'group', id: movingGroup.id },
        ],
        target.id,
      ),
    ).toBe(true)

    expect(store.objects[0]?.groupId).toBe(target.id)
    expect(getObjectWorldTransform(store.objects[0]!, store.groups).position.x).toBeCloseTo(0, 4)
    expect(store.groups.find((group) => group.id === movingGroup.id)?.parentGroupId).toBe(target.id)
    const movedGroup = store.groups.find((group) => group.id === movingGroup.id)
    expect(movedGroup && getGroupWorldTransform(movedGroup, store.groups).position.x).toBeCloseTo(
      3,
      4,
    )
  })

  it('同一批里组与它的成员一起拖时只移动组，不会重复换算', () => {
    const store = useProjectStore()
    const target = store.addGroup()
    const movingGroup = store.addGroup()
    if (!target || !movingGroup) {
      throw new Error('建组失败')
    }
    store.setGroupTransform(target.id, {
      position: { x: 2, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    store.setGroupTransform(movingGroup.id, {
      position: { x: 5, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    })
    store.selectGroup(movingGroup.id)
    const object = store.addObject('box')
    if (!object) {
      throw new Error('对象创建失败')
    }

    store.moveNodesToGroup(
      [
        { kind: 'group', id: movingGroup.id },
        { kind: 'object', id: object.id },
      ],
      target.id,
    )

    expect(store.groups.find((group) => group.id === movingGroup.id)?.parentGroupId).toBe(target.id)
    expect(store.objects[0]?.groupId).toBe(movingGroup.id)
    expect(getObjectWorldTransform(store.objects[0]!, store.groups).position.x).toBeCloseTo(0, 4)
  })

  it('选择集可混合对象与组，多选时 Gizmo 不指向单个节点', () => {
    const store = useProjectStore()
    const object = store.addObject('box')
    const group = store.addGroup()
    if (!object || !group) {
      throw new Error('创建失败')
    }

    store.setSelection([
      { kind: 'object', id: object.id },
      { kind: 'group', id: group.id },
      { kind: 'object', id: 'missing-object' },
    ])

    expect(store.selectedObjectIds).toEqual([object.id])
    expect(store.selectedGroupIds).toEqual([group.id])
    expect(store.selectedNodeCount).toBe(2)
    expect(store.selection).toBeNull()

    store.toggleNodeSelection({ kind: 'group', id: group.id })
    expect(store.selectedGroupIds).toEqual([])
    expect(store.selection).toEqual({ kind: 'object', id: object.id })
  })

  it('撤销可回滚新增对象并清理选择集', () => {
    const store = useProjectStore()
    expect(store.canUndo).toBe(false)
    expect(store.undo()).toBe(false)

    store.addObject('box')
    expect(store.canUndo).toBe(true)

    expect(store.undo()).toBe(true)
    expect(store.objects).toEqual([])
    expect(store.selectedObjectIds).toEqual([])
    expect(store.canUndo).toBe(false)
  })

  it('撤销按栈顺序回滚对象改名、可见性与组新增', () => {
    const store = useProjectStore()
    store.loadProject(createProject())
    const group = store.addGroup()
    if (!group) {
      throw new Error('创建组失败')
    }
    store.selectGroup(group.id)
    const object = store.addObject('sphere')
    if (!object) {
      throw new Error('创建对象失败')
    }
    const originalName = object.name
    store.renameObject(object.id, '球体改名')
    store.setObjectVisible(object.id, false)

    store.undo()
    expect(store.objects.find((item) => item.id === object.id)?.visible).toBe(true)

    store.undo()
    expect(store.objects.find((item) => item.id === object.id)?.name).toBe(originalName)

    store.undo()
    expect(store.objects.find((item) => item.id === object.id)).toBeUndefined()

    store.undo()
    expect(store.groups).toEqual([])
    expect(store.canUndo).toBe(false)
  })

  it('撤销删除组会恢复子组与组内模型', () => {
    const store = useProjectStore()
    const rootObject = store.addObject('box')
    const outer = store.addGroup()
    if (!rootObject || !outer) {
      throw new Error('创建失败')
    }
    store.selectGroup(outer.id)
    const inner = store.addGroup()
    store.selectGroup(inner?.id ?? null)
    const member = store.addObject('cylinder')
    if (!inner || !member) {
      throw new Error('创建失败')
    }

    expect(store.deleteGroup(outer.id)).toBe(true)
    expect(store.undo()).toBe(true)

    expect(store.groups.map((group) => group.id)).toEqual([outer.id, inner.id])
    expect(store.objects.map((object) => object.id)).toEqual([rootObject.id, member.id])
  })

  it('撤销栈只保留最近 SCENE_HISTORY_LIMIT 次修改，载入项目后清空', () => {
    const store = useProjectStore()
    store.loadProject(createProject())
    const object = store.objects[0]
    if (!object) {
      throw new Error('缺少对象')
    }

    for (let index = 0; index < SCENE_HISTORY_LIMIT + 5; index += 1) {
      store.setObjectVisible(object.id, index % 2 === 1)
    }

    let undoneCount = 0
    while (store.undo()) {
      undoneCount += 1
    }
    expect(undoneCount).toBe(SCENE_HISTORY_LIMIT)

    store.addObject('box')
    store.loadProject(createProject())
    expect(store.canUndo).toBe(false)
  })

  it('删除组会级联移除子组与组内模型，并清理选择集', () => {
    const store = useProjectStore()
    const rootObject = store.addObject('box')
    const outer = store.addGroup()
    const inner = store.addGroup()
    if (!rootObject || !outer || !inner) {
      throw new Error('创建失败')
    }
    store.moveNodesToGroup([{ kind: 'group', id: inner.id }], outer.id)
    store.selectGroup(outer.id)
    const outerObject = store.addObject('sphere')
    store.selectGroup(inner.id)
    const innerObject = store.addObject('cylinder')
    if (!outerObject || !innerObject) {
      throw new Error('对象创建失败')
    }

    expect(store.deleteGroup(outer.id)).toBe(true)

    expect(store.groups).toEqual([])
    expect(store.objects.map((object) => object.id)).toEqual([rootObject.id])
    expect(store.selectedGroupIds).toEqual([])
    expect(store.selectedObjectIds).toEqual([])
    expect(store.isDirty).toBe(true)
    expect(store.deleteGroup(outer.id)).toBe(false)
  })
})
