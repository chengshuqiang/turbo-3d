import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  DEFAULT_OBJECT_COLOR,
  GEOMETRY_PARAMETERS_BY_TYPE,
  PRIMITIVE_LABELS,
  SCENE_MAX_OBJECTS,
  withGeometryDefaults,
} from '@3d-studio/shared'
import type {
  CameraState,
  GeometryParameterKey,
  PrimitiveType,
  Project,
  SceneObject,
  Transform,
} from '@3d-studio/shared'
import {
  DEFAULT_PROJECT_DESCRIPTION,
  DEFAULT_PROJECT_NAME,
  DUPLICATE_OBJECT_SUFFIX,
  OBJECT_NAME_START_INDEX,
  OBJECT_DUPLICATE_OFFSET_X,
} from '../constant'
import type { AxisKey, LoadedProject, TransformGroup } from '../types'
import { createDefaultCameraState, isSameCameraState, normalizeCameraState } from '../utils/camera'
import { createSceneObjectId } from '../utils/id'
import { clampTransformValue, cloneSceneObject, createDefaultTransform } from '../utils/transform'

/**
 * 场景状态唯一来源。
 *
 * 约定：三维场景不直接改状态，只上报“选中了谁”；所有几何与外观变更都经由本 store，
 * 再由 SceneViewport 的 watcher 单向同步到 Three.js，避免双向写入造成状态漂移。
 */
export const useProjectStore = defineStore('project', () => {
  const projectId = ref<string | null>(null)
  const projectName = ref(DEFAULT_PROJECT_NAME)
  const projectDescription = ref(DEFAULT_PROJECT_DESCRIPTION)
  const objects = ref<SceneObject[]>([])
  const selectedId = ref<string | null>(null)
  const camera = ref<CameraState | null>(null)
  const isDirty = ref(false)
  const lastSavedAt = ref<string | null>(null)

  const objectCount = computed(() => objects.value.length)
  const canAddObject = computed(() => objects.value.length < SCENE_MAX_OBJECTS)
  const selectedObject = computed<SceneObject | null>(
    () => objects.value.find((item) => item.id === selectedId.value) ?? null,
  )
  const canRemoveSelected = computed(() => selectedId.value !== null)

  function findObject(id: string): SceneObject | undefined {
    return objects.value.find((item) => item.id === id)
  }

  /** 同类对象按序号命名，避免出现多个同名条目。 */
  function buildObjectName(type: PrimitiveType): string {
    const sameTypeCount = objects.value.filter((item) => item.type === type).length
    return `${PRIMITIVE_LABELS[type]} ${sameTypeCount + OBJECT_NAME_START_INDEX}`
  }

  function addObject(type: PrimitiveType): SceneObject | null {
    if (!canAddObject.value) {
      return null
    }
    const geometry = withGeometryDefaults(type)
    const object: SceneObject = {
      id: createSceneObjectId(),
      name: buildObjectName(type),
      type,
      visible: true,
      color: DEFAULT_OBJECT_COLOR,
      geometry,
      transform: createDefaultTransform(type, objects.value.length, geometry),
    }
    objects.value = [...objects.value, object]
    selectedId.value = object.id
    isDirty.value = true
    return object
  }

  function addImportedMesh(assetId: string, name: string): SceneObject | null {
    if (!canAddObject.value || !projectId.value) {
      return null
    }
    const object: SceneObject = {
      id: createSceneObjectId(),
      name,
      type: 'importedMesh',
      assetId,
      visible: true,
      color: DEFAULT_OBJECT_COLOR,
      transform: createDefaultTransform('box', objects.value.length),
    }
    objects.value = [...objects.value, object]
    selectedId.value = object.id
    isDirty.value = true
    return object
  }

  function duplicateSelectedObject(): SceneObject | null {
    const source = selectedObject.value
    if (!source || !canAddObject.value) {
      return null
    }

    const baseName = `${source.name}${DUPLICATE_OBJECT_SUFFIX}`
    let name = baseName
    let suffix = 2
    while (objects.value.some((object) => object.name === name)) {
      name = `${baseName} ${suffix}`
      suffix += 1
    }

    const duplicate = cloneSceneObject(source)
    duplicate.id = createSceneObjectId()
    duplicate.name = name
    duplicate.visible = true
    duplicate.transform.position.x = clampTransformValue(
      'position',
      duplicate.transform.position.x + OBJECT_DUPLICATE_OFFSET_X,
    )
    objects.value = [...objects.value, duplicate]
    selectedId.value = duplicate.id
    isDirty.value = true
    return duplicate
  }

  function selectObject(id: string | null): void {
    selectedId.value = id !== null && findObject(id) ? id : null
  }

  /** 修改项目名称。名称会随项目一起保存，因此需要标记未保存。 */
  function setProjectName(name: string): void {
    if (projectName.value === name) {
      return
    }
    projectName.value = name
    isDirty.value = true
  }

  function renameObject(id: string, name: string): void {
    const object = findObject(id)
    const nextName = name.trim()
    if (!object || nextName === '' || nextName === object.name) {
      return
    }
    object.name = nextName
    isDirty.value = true
  }

  function setObjectVisible(id: string, visible: boolean): void {
    const object = findObject(id)
    if (!object || object.visible === visible) {
      return
    }
    object.visible = visible
    isDirty.value = true
  }

  function toggleObjectVisible(id: string): void {
    const object = findObject(id)
    if (object) {
      setObjectVisible(id, !object.visible)
    }
  }

  function setObjectColor(id: string, color: string): void {
    const object = findObject(id)
    if (!object || object.color === color) {
      return
    }
    object.color = color
    isDirty.value = true
  }

  function setGeometryParameter(id: string, key: GeometryParameterKey, value: number): void {
    const object = findObject(id)
    if (!object || object.type === 'importedMesh' || !Number.isFinite(value)) {
      return
    }
    const definition = GEOMETRY_PARAMETERS_BY_TYPE[object.type].find(
      (parameter) => parameter.key === key,
    )
    if (!definition) {
      return
    }
    const boundedValue = Math.min(definition.max, Math.max(definition.min, value))
    const nextValue =
      definition.precision === 0
        ? Math.round(boundedValue)
        : Number(boundedValue.toFixed(definition.precision))
    const currentGeometry = withGeometryDefaults(object.type, object.geometry)
    if (currentGeometry[key] === nextValue) {
      return
    }
    object.geometry = { ...currentGeometry, [key]: nextValue }
    isDirty.value = true
  }

  function setObjectTransform(id: string, transform: Transform): void {
    const object = findObject(id)
    if (!object) {
      return
    }
    const nextTransform: Transform = {
      position: {
        x: clampTransformValue('position', transform.position.x),
        y: clampTransformValue('position', transform.position.y),
        z: clampTransformValue('position', transform.position.z),
      },
      rotation: {
        x: clampTransformValue('rotation', transform.rotation.x),
        y: clampTransformValue('rotation', transform.rotation.y),
        z: clampTransformValue('rotation', transform.rotation.z),
      },
      scale: {
        x: clampTransformValue('scale', transform.scale.x),
        y: clampTransformValue('scale', transform.scale.y),
        z: clampTransformValue('scale', transform.scale.z),
      },
    }
    if (
      (['position', 'rotation', 'scale'] as const).every((group) =>
        (['x', 'y', 'z'] as const).every(
          (axis) => object.transform[group][axis] === nextTransform[group][axis],
        ),
      )
    ) {
      return
    }
    object.transform = nextTransform
    isDirty.value = true
  }

  /** 更新单个轴上的变换分量，写入前统一做范围收敛。 */
  function updateTransformAxis(
    id: string,
    group: TransformGroup,
    axis: AxisKey,
    value: number,
  ): void {
    const object = findObject(id)
    if (!object) {
      return
    }
    const nextValue = clampTransformValue(group, value)
    if (object.transform[group][axis] === nextValue) {
      return
    }
    object.transform[group] = { ...object.transform[group], [axis]: nextValue }
    isDirty.value = true
  }

  function removeObject(id: string): void {
    if (!findObject(id)) {
      return
    }
    objects.value = objects.value.filter((item) => item.id !== id)
    if (selectedId.value === id) {
      selectedId.value = null
    }
    isDirty.value = true
  }

  function removeSelectedObject(): void {
    if (selectedId.value) {
      removeObject(selectedId.value)
    }
  }

  /**
   * 视角变化后写回相机状态；相机随项目保存，因此同样计入未保存。
   *
   * `camera` 为 `null` 表示仍在默认视角，此时以默认值为基准比较：
   * 场景初始化、重置视角、阻尼收敛都会上报一次与默认值等价的相机状态，
   * 直接置脏会让「什么都没做」的新场景也显示未保存。
   */
  function setCameraState(state: CameraState): void {
    const next = normalizeCameraState(state)
    const baseline = camera.value ?? createDefaultCameraState()
    if (isSameCameraState(baseline, next)) {
      return
    }
    camera.value = next
    isDirty.value = true
  }

  /** 载入项目：覆盖场景状态并重置脏标记。 */
  function loadProject(project: LoadedProject): void {
    projectId.value = project.id
    projectName.value = project.name
    projectDescription.value = project.description
    objects.value = project.objects.map(cloneSceneObject)
    camera.value = project.camera ? normalizeCameraState(project.camera) : null
    selectedId.value = null
    isDirty.value = false
    // 载入的项目本身是已持久化的，把保存时间带出来，避免头部状态区一片空白。
    lastSavedAt.value = project.updatedAt
  }

  /** 保存成功后同步服务端分配的 ID 与时间戳。 */
  function markSaved(project: Project): void {
    projectId.value = project.id
    projectName.value = project.name
    projectDescription.value = project.description
    // 相机随项目一起落库，同步回来作为后续脏判断的基准，避免保存后又立刻显示未保存。
    camera.value = project.camera ? normalizeCameraState(project.camera) : null
    isDirty.value = false
    lastSavedAt.value = project.updatedAt
  }

  /** 新建场景：清空全部状态，回到初始视图（相机由调用方重置）。 */
  function resetScene(): void {
    projectId.value = null
    projectName.value = DEFAULT_PROJECT_NAME
    projectDescription.value = DEFAULT_PROJECT_DESCRIPTION
    objects.value = []
    selectedId.value = null
    camera.value = null
    isDirty.value = false
    lastSavedAt.value = null
  }

  /** 当前项目被删除后，解除与项目的绑定但保留场景内容。 */
  function detachProject(): void {
    projectId.value = null
    lastSavedAt.value = null
    isDirty.value = true
  }

  return {
    projectId,
    projectName,
    projectDescription,
    objects,
    selectedId,
    camera,
    isDirty,
    lastSavedAt,
    objectCount,
    canAddObject,
    canRemoveSelected,
    selectedObject,
    addObject,
    addImportedMesh,
    duplicateSelectedObject,
    selectObject,
    setProjectName,
    renameObject,
    setObjectVisible,
    toggleObjectVisible,
    setObjectColor,
    setGeometryParameter,
    setObjectTransform,
    updateTransformAxis,
    removeObject,
    removeSelectedObject,
    setCameraState,
    loadProject,
    markSaved,
    resetScene,
    detachProject,
  }
})
