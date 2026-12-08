import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { DEFAULT_OBJECT_COLOR, SCALE_MIN, SCENE_MAX_OBJECTS } from '@3d-studio/shared'
import type { CameraState, Project } from '@3d-studio/shared'
import { useProjectStore } from '../../../src/stores/use-project-store'
import {
  CAMERA_DEFAULT_POSITION,
  CAMERA_DEFAULT_TARGET,
  DEFAULT_PROJECT_NAME,
  OBJECT_DUPLICATE_OFFSET_X,
} from '../../../src/constant'

function createProject(overrides: Partial<Project> = {}): Project {
  return {
    id: 'project-1',
    name: '测试项目',
    description: '描述',
    objectCount: 1,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-02T00:00:00.000Z',
    camera: { position: { x: 1, y: 2, z: 3 }, target: { x: 0, y: 0, z: 0 } },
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
})
