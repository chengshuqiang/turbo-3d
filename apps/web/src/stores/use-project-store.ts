import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  DEFAULT_OBJECT_COLOR,
  GEOMETRY_PARAMETERS_BY_TYPE,
  GROUP_MAX_DEPTH,
  PRIMITIVE_LABELS,
  SCENE_MAX_GROUPS,
  SCENE_MAX_OBJECTS,
  withGeometryDefaults,
} from '@3d-studio/shared'
import type {
  CameraState,
  GeometryParameterKey,
  PrimitiveType,
  Project,
  SceneGroup,
  SceneObject,
  Transform,
} from '@3d-studio/shared'
import {
  DEFAULT_PROJECT_DESCRIPTION,
  DEFAULT_PROJECT_NAME,
  DUPLICATE_OBJECT_SUFFIX,
  GROUP_NAME_PREFIX,
  GROUP_NAME_START_INDEX,
  OBJECT_NAME_START_INDEX,
  OBJECT_DUPLICATE_OFFSET_X,
} from '@/constant'
import type { AxisKey, LoadedProject, SceneNodeRef, SceneSelection, TransformGroup } from '@/types'
import { createDefaultCameraState, isSameCameraState, normalizeCameraState } from '@/utils/camera'
import {
  averagePosition,
  cloneSceneGroup,
  createIdentityTransform,
  getGroupDepth,
  getGroupSubtreeHeight,
  getGroupWorldTransform,
  getObjectWorldTransform,
  isDescendantGroup,
  normalizeSceneGroups,
  toLocalTransform,
  toWorldTransform,
} from '@/utils/group'
import { createSceneObjectId } from '@/utils/id'
import { createVec3 } from '@/utils/vector'
import {
  clampSceneTransform,
  clampTransformValue,
  cloneSceneObject,
  createDefaultTransform,
} from '@/utils/transform'

/**
 * 场景状态唯一来源。
 *
 * 约定：三维场景不直接改状态，只上报“选中了谁”；所有几何与外观变更都经由本 store，
 * 再由 SceneViewport 的 watcher 单向同步到 Three.js，避免双向写入造成状态漂移。
 *
 * 组是一等实体：组的成员对象保存**相对组**的局部变换，因此组自身移动/旋转/缩放会带动成员。
 */
export const useProjectStore = defineStore('project', () => {
  const projectId = ref<string | null>(null)
  const projectName = ref(DEFAULT_PROJECT_NAME)
  const projectDescription = ref(DEFAULT_PROJECT_DESCRIPTION)
  const objects = ref<SceneObject[]>([])
  const groups = ref<SceneGroup[]>([])
  const selectedObjectIds = ref<string[]>([])
  const selectedGroupId = ref<string | null>(null)
  const camera = ref<CameraState | null>(null)
  const isDirty = ref(false)
  const lastSavedAt = ref<string | null>(null)

  const objectCount = computed(() => objects.value.length)
  const groupCount = computed(() => groups.value.length)
  const canAddObject = computed(() => objects.value.length < SCENE_MAX_OBJECTS)
  const canAddGroup = computed(() => groups.value.length < SCENE_MAX_GROUPS)
  const selectedGroup = computed<SceneGroup | null>(
    () => groups.value.find((group) => group.id === selectedGroupId.value) ?? null,
  )
  /** 单选对象时才有主选中对象：多选时 Gizmo 与属性面板都不指向单个对象。 */
  const selectedId = computed<string | null>(() => {
    if (selectedGroupId.value !== null || selectedObjectIds.value.length !== 1) {
      return null
    }
    return selectedObjectIds.value[0] ?? null
  })
  const selectedObject = computed<SceneObject | null>(
    () => objects.value.find((item) => item.id === selectedId.value) ?? null,
  )
  const selection = computed<SceneSelection | null>(() => {
    const group = selectedGroup.value
    if (group) {
      return { kind: 'group', id: group.id }
    }
    const id = selectedId.value
    return id ? { kind: 'object', id } : null
  })
  const canGroupSelection = computed(() => selectedObjectIds.value.length > 0)
  const canRemoveSelected = computed(
    () => selectedId.value !== null || selectedGroupId.value !== null,
  )

  function findObject(id: string): SceneObject | undefined {
    return objects.value.find((item) => item.id === id)
  }

  function findGroup(id: string): SceneGroup | undefined {
    return groups.value.find((item) => item.id === id)
  }

  /** 去掉可选字段 `groupId`，避免残留悬空引用。 */
  function detachFromGroup(object: SceneObject): SceneObject {
    const next = { ...object }
    delete next.groupId
    return next
  }

  /** 同类对象按序号命名，避免出现多个同名条目。 */
  function buildObjectName(type: PrimitiveType): string {
    const sameTypeCount = objects.value.filter((item) => item.type === type).length
    return `${PRIMITIVE_LABELS[type]} ${sameTypeCount + OBJECT_NAME_START_INDEX}`
  }

  /** 组按序号命名，跳过已被占用的名称。 */
  function buildGroupName(): string {
    let index = groups.value.length + GROUP_NAME_START_INDEX
    let name = `${GROUP_NAME_PREFIX} ${index}`
    while (groups.value.some((group) => group.name === name)) {
      index += 1
      name = `${GROUP_NAME_PREFIX} ${index}`
    }
    return name
  }

  /**
   * 新对象按世界坐标生成，若当前选中了组则换算成该组的局部变换，
   * 保证模型既落在组里，又不会因为组变换而跳到别处。
   */
  function placeNewObjectTransform(
    worldTransform: Transform,
    parentGroup: SceneGroup | null,
  ): Transform {
    if (!parentGroup) {
      return worldTransform
    }
    return clampSceneTransform(
      toLocalTransform(worldTransform, getGroupWorldTransform(parentGroup, groups.value)),
    )
  }

  function addObject(type: PrimitiveType): SceneObject | null {
    if (!canAddObject.value) {
      return null
    }
    const geometry = withGeometryDefaults(type)
    const parentGroup = selectedGroup.value
    const object: SceneObject = {
      id: createSceneObjectId(),
      name: buildObjectName(type),
      type,
      visible: true,
      color: DEFAULT_OBJECT_COLOR,
      geometry,
      transform: placeNewObjectTransform(
        createDefaultTransform(type, objects.value.length, geometry),
        parentGroup,
      ),
      ...(parentGroup ? { groupId: parentGroup.id } : {}),
    }
    objects.value = [...objects.value, object]
    if (parentGroup) {
      // 保持组选中：连续添加的几何体都会进入同一个组。
      selectedGroupId.value = parentGroup.id
      selectedObjectIds.value = []
    } else {
      selectedObjectIds.value = [object.id]
      selectedGroupId.value = null
    }
    isDirty.value = true
    return object
  }

  function addImportedMesh(assetId: string, name: string): SceneObject | null {
    if (!canAddObject.value || !projectId.value) {
      return null
    }
    const parentGroup = selectedGroup.value
    const object: SceneObject = {
      id: createSceneObjectId(),
      name,
      type: 'importedMesh',
      assetId,
      visible: true,
      color: DEFAULT_OBJECT_COLOR,
      transform: placeNewObjectTransform(
        createDefaultTransform('box', objects.value.length),
        parentGroup,
      ),
      ...(parentGroup ? { groupId: parentGroup.id } : {}),
    }
    objects.value = [...objects.value, object]
    if (parentGroup) {
      selectedGroupId.value = parentGroup.id
      selectedObjectIds.value = []
    } else {
      selectedObjectIds.value = [object.id]
      selectedGroupId.value = null
    }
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
    selectedObjectIds.value = [duplicate.id]
    selectedGroupId.value = null
    isDirty.value = true
    return duplicate
  }

  /** 单选：替换整个选择集，并清空组选择（对象与组互斥选中）。 */
  function selectObject(id: string | null): void {
    selectedObjectIds.value = id !== null && findObject(id) ? [id] : []
    selectedGroupId.value = null
  }

  /** Ctrl/⌘ + 点击：把对象加入或移出多选集。 */
  function toggleObjectSelection(id: string): void {
    if (!findObject(id)) {
      return
    }
    selectedGroupId.value = null
    selectedObjectIds.value = selectedObjectIds.value.includes(id)
      ? selectedObjectIds.value.filter((item) => item !== id)
      : [...selectedObjectIds.value, id]
  }

  /** Shift + 点击：按场景列表顺序选中锚点到目标之间的所有对象。 */
  function selectObjectRange(id: string): void {
    if (!findObject(id)) {
      return
    }
    const anchorId = selectedObjectIds.value.at(-1)
    const anchorIndex = anchorId ? objects.value.findIndex((item) => item.id === anchorId) : -1
    const targetIndex = objects.value.findIndex((item) => item.id === id)
    if (anchorIndex < 0 || targetIndex < 0) {
      selectObject(id)
      return
    }
    const start = Math.min(anchorIndex, targetIndex)
    const end = Math.max(anchorIndex, targetIndex)
    selectedObjectIds.value = objects.value.slice(start, end + 1).map((object) => object.id)
    selectedGroupId.value = null
  }

  /** 选中组：清空对象选择，Gizmo 与属性面板转为编辑组自身。 */
  function selectGroup(id: string | null): void {
    selectedGroupId.value = id !== null && findGroup(id) ? id : null
    selectedObjectIds.value = []
  }

  function clearSelection(): void {
    selectedObjectIds.value = []
    selectedGroupId.value = null
  }

  /** 新建空组：可以先建组，再把对象放进去。 */
  function addGroup(): SceneGroup | null {
    if (!canAddGroup.value) {
      return null
    }
    const group: SceneGroup = {
      id: createSceneObjectId(),
      name: buildGroupName(),
      visible: true,
      transform: createIdentityTransform(),
    }
    groups.value = [...groups.value, group]
    selectedGroupId.value = group.id
    selectedObjectIds.value = []
    isDirty.value = true
    return group
  }

  /**
   * 把当前选中的对象合入一个新组。
   *
   * 组以选中对象的平均位置为原点，成员对象的变换改写为相对该原点，
   * 因此建组瞬间模型在视图里的位置不变。
   */
  function groupSelectedObjects(): SceneGroup | null {
    const selected = objects.value.filter((object) => selectedObjectIds.value.includes(object.id))
    if (selected.length === 0 || !canAddGroup.value) {
      return null
    }

    const center = averagePosition(
      selected.map((object) => getObjectWorldTransform(object, groups.value).position),
    )
    const group: SceneGroup = {
      id: createSceneObjectId(),
      name: buildGroupName(),
      visible: true,
      transform: {
        position: center,
        rotation: createVec3(0, 0, 0),
        scale: createVec3(1, 1, 1),
      },
    }
    groups.value = [...groups.value, group]

    const selectedIdSet = new Set(selected.map((object) => object.id))
    objects.value = objects.value.map((object) => {
      if (!selectedIdSet.has(object.id)) {
        return object
      }
      const world = getObjectWorldTransform(object, groups.value)
      return {
        ...object,
        groupId: group.id,
        transform: clampSceneTransform(toLocalTransform(world, group.transform)),
      }
    })

    selectedGroupId.value = group.id
    selectedObjectIds.value = []
    isDirty.value = true
    return group
  }

  /**
   * 解散组：成员对象与子组换算后挂到本组的父级（没有父级则回到根级），
   * 视图中的位置保持不变，组本身被移除。
   */
  function ungroup(groupId?: string | null): boolean {
    const targetId = groupId ?? selectedGroupId.value
    const group = targetId ? findGroup(targetId) : undefined
    if (!targetId || !group) {
      return false
    }

    const groupWorld = getGroupWorldTransform(group, groups.value)
    const parentGroup = group.parentGroupId ? findGroup(group.parentGroupId) : undefined
    const parentWorld = parentGroup
      ? getGroupWorldTransform(parentGroup, groups.value)
      : createIdentityTransform()

    const members = objects.value.filter((object) => object.groupId === targetId)
    objects.value = objects.value.map((object) => {
      if (object.groupId !== targetId) {
        return object
      }
      const local = clampSceneTransform(
        toLocalTransform(toWorldTransform(object.transform, groupWorld), parentWorld),
      )
      return parentGroup
        ? { ...object, groupId: parentGroup.id, transform: local }
        : { ...detachFromGroup(object), transform: local }
    })

    groups.value = groups.value
      .filter((item) => item.id !== targetId)
      .map((item) => {
        if (item.parentGroupId !== targetId) {
          return item
        }
        const local = clampSceneTransform(
          toLocalTransform(toWorldTransform(item.transform, groupWorld), parentWorld),
        )
        if (!parentGroup) {
          const { parentGroupId: _removedParentId, ...rest } = item
          return { ...rest, transform: local }
        }
        return { ...item, parentGroupId: parentGroup.id, transform: local }
      })
    selectedGroupId.value = selectedGroupId.value === targetId ? null : selectedGroupId.value
    selectedObjectIds.value = members.length > 0 ? [members[0]!.id] : []
    isDirty.value = true
    return true
  }

  /**
   * 把对象或组移动到指定父组（null 表示根级），并保持世界变换不变。
   *
   * 拒绝非法移动：目标父组不存在、移进自身或自己的后代、超过嵌套层数上限。
   */
  function moveNodeToGroup(node: SceneNodeRef, parentGroupId: string | null): boolean {
    const parentGroup = parentGroupId !== null ? findGroup(parentGroupId) : undefined
    if (parentGroupId !== null && !parentGroup) {
      return false
    }
    const parentWorld = parentGroup
      ? getGroupWorldTransform(parentGroup, groups.value)
      : createIdentityTransform()

    if (node.kind === 'object') {
      const object = findObject(node.id)
      if (!object || (object.groupId ?? null) === parentGroupId) {
        return false
      }
      const local = clampSceneTransform(
        toLocalTransform(getObjectWorldTransform(object, groups.value), parentWorld),
      )
      objects.value = objects.value.map((item) => {
        if (item.id !== node.id) {
          return item
        }
        return parentGroup
          ? { ...item, groupId: parentGroup.id, transform: local }
          : { ...detachFromGroup(item), transform: local }
      })
      isDirty.value = true
      return true
    }

    const movingGroup = findGroup(node.id)
    if (!movingGroup || (movingGroup.parentGroupId ?? null) === parentGroupId) {
      return false
    }
    if (
      parentGroup &&
      (parentGroup.id === movingGroup.id ||
        isDescendantGroup(groups.value, parentGroup.id, movingGroup.id))
    ) {
      return false
    }
    if (parentGroup) {
      const deepest =
        getGroupDepth(groups.value, parentGroup.id) +
        getGroupSubtreeHeight(groups.value, movingGroup.id) +
        1
      if (deepest > GROUP_MAX_DEPTH) {
        return false
      }
    }
    const local = clampSceneTransform(
      toLocalTransform(getGroupWorldTransform(movingGroup, groups.value), parentWorld),
    )
    groups.value = groups.value.map((item) => {
      if (item.id !== movingGroup.id) {
        return item
      }
      if (!parentGroup) {
        const { parentGroupId: _removedParentId, ...rest } = item
        return { ...rest, transform: local }
      }
      return { ...item, parentGroupId: parentGroup.id, transform: local }
    })
    isDirty.value = true
    return true
  }

  function renameGroup(id: string, name: string): void {
    const group = findGroup(id)
    const nextName = name.trim()
    if (!group || nextName === '' || nextName === group.name) {
      return
    }
    group.name = nextName
    isDirty.value = true
  }

  function setGroupVisible(id: string, visible: boolean): void {
    const group = findGroup(id)
    if (!group || group.visible === visible) {
      return
    }
    group.visible = visible
    isDirty.value = true
  }

  function toggleGroupVisible(id: string): void {
    const group = findGroup(id)
    if (group) {
      setGroupVisible(id, !group.visible)
    }
  }

  /** 写入组的整体变换（Gizmo 拖动结束或属性面板提交）。 */
  function setGroupTransform(id: string, transform: Transform): void {
    const group = findGroup(id)
    if (!group) {
      return
    }
    const nextTransform = clampSceneTransform(transform)
    if (
      (['position', 'rotation', 'scale'] as const).every((key) =>
        (['x', 'y', 'z'] as const).every(
          (axis) => group.transform[key][axis] === nextTransform[key][axis],
        ),
      )
    ) {
      return
    }
    group.transform = nextTransform
    isDirty.value = true
  }

  function updateGroupTransformAxis(
    id: string,
    groupKey: TransformGroup,
    axis: AxisKey,
    value: number,
  ): void {
    const group = findGroup(id)
    if (!group) {
      return
    }
    const nextValue = clampTransformValue(groupKey, value)
    if (group.transform[groupKey][axis] === nextValue) {
      return
    }
    group.transform[groupKey] = { ...group.transform[groupKey], [axis]: nextValue }
    isDirty.value = true
  }

  /** 统一入口：视口 Gizmo 回传的变换按选中类型写入对象或组。 */
  function setSceneTransform(selection: SceneSelection, transform: Transform): void {
    if (selection.kind === 'group') {
      setGroupTransform(selection.id, transform)
      return
    }
    setObjectTransform(selection.id, transform)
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
    const nextTransform = clampSceneTransform(transform)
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
    selectedObjectIds.value = selectedObjectIds.value.filter((item) => item !== id)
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
    const normalized = normalizeSceneGroups(project.objects, project.groups)
    projectId.value = project.id
    projectName.value = project.name
    projectDescription.value = project.description
    objects.value = normalized.objects.map(cloneSceneObject)
    groups.value = normalized.groups.map(cloneSceneGroup)
    camera.value = project.camera ? normalizeCameraState(project.camera) : null
    clearSelection()
    isDirty.value = false
    // 载入的项目本身是已持久化的，把保存时间带出来，避免头部状态区一片空白。
    lastSavedAt.value = project.updatedAt
  }

  /** 保存成功后同步服务端分配的 ID 与时间戳。 */
  function markSaved(project: Project): void {
    const normalized = normalizeSceneGroups(project.objects, project.groups)
    projectId.value = project.id
    projectName.value = project.name
    projectDescription.value = project.description
    objects.value = normalized.objects.map(cloneSceneObject)
    groups.value = normalized.groups.map(cloneSceneGroup)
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
    groups.value = []
    clearSelection()
    camera.value = null
    isDirty.value = false
    lastSavedAt.value = null
  }

  /** 用模板内容开始一个未保存的草稿场景。 */
  function startDraftScene(input: {
    name: string
    description: string
    objects: SceneObject[]
    groups: SceneGroup[]
    camera: CameraState | null
  }): void {
    const normalized = normalizeSceneGroups(input.objects, input.groups)
    projectId.value = null
    projectName.value = input.name
    projectDescription.value = input.description
    objects.value = normalized.objects.map(cloneSceneObject)
    groups.value = normalized.groups.map(cloneSceneGroup)
    clearSelection()
    camera.value = input.camera ? normalizeCameraState(input.camera) : null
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
    groups,
    selectedId,
    selectedObjectIds,
    selectedGroupId,
    selectedGroup,
    selection,
    camera,
    isDirty,
    lastSavedAt,
    objectCount,
    groupCount,
    canAddObject,
    canAddGroup,
    canGroupSelection,
    canRemoveSelected,
    selectedObject,
    addObject,
    addImportedMesh,
    duplicateSelectedObject,
    selectObject,
    toggleObjectSelection,
    selectObjectRange,
    selectGroup,
    clearSelection,
    addGroup,
    groupSelectedObjects,
    ungroup,
    moveNodeToGroup,
    renameGroup,
    setGroupVisible,
    toggleGroupVisible,
    setGroupTransform,
    updateGroupTransformAxis,
    setSceneTransform,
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
    startDraftScene,
    detachProject,
  }
})
