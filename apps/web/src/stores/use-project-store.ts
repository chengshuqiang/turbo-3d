import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import {
  DEFAULT_OBJECT_COLOR,
  GEOMETRY_PARAMETERS_BY_TYPE,
  PRIMITIVE_LABELS,
  SCENE_MAX_GROUPS,
  SCENE_MAX_OBJECTS,
  findPresetModel,
  isPrimitiveType,
  withGeometryDefaults,
} from '@3d-studio/shared'
import type {
  CameraState,
  GeometryParameterKey,
  PresetModelId,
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
  SCENE_HISTORY_LIMIT,
} from '@/constant'
import type {
  AxisKey,
  LoadedProject,
  SceneHistorySnapshot,
  SceneNodeRef,
  SceneSelection,
  TransformGroup,
} from '@/types'
import { createDefaultCameraState, isSameCameraState, normalizeCameraState } from '@/utils/camera'
import {
  averagePosition,
  canNestGroup,
  cloneSceneGroup,
  collectGroupSubtreeIds,
  createIdentityTransform,
  getGroupWorldTransform,
  getNodeParentGroupId,
  getObjectWorldTransform,
  normalizeSceneGroups,
  pruneNestedNodes,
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
  const selectedGroupIds = ref<string[]>([])
  const camera = ref<CameraState | null>(null)
  const isDirty = ref(false)
  const lastSavedAt = ref<string | null>(null)
  /** 撤销栈：只记录对象与组，不记录相机与选择集。 */
  const history = ref<SceneHistorySnapshot[]>([])

  const objectCount = computed(() => objects.value.length)
  const groupCount = computed(() => groups.value.length)
  const canAddObject = computed(() => objects.value.length < SCENE_MAX_OBJECTS)
  const canAddGroup = computed(() => groups.value.length < SCENE_MAX_GROUPS)
  /** 只选中一个组时才有“当前组”：属性面板与新增对象都指向它。 */
  const selectedGroupId = computed<string | null>(() =>
    selectedGroupIds.value.length === 1 ? (selectedGroupIds.value[0] ?? null) : null,
  )
  const selectedGroup = computed<SceneGroup | null>(
    () => groups.value.find((group) => group.id === selectedGroupId.value) ?? null,
  )
  /** 选择集里的节点总数（对象 + 组）：多选时 Gizmo 与属性面板都不指向单个节点。 */
  const selectedNodeCount = computed(
    () => selectedObjectIds.value.length + selectedGroupIds.value.length,
  )
  /** 只选中一个对象时才有主选中对象。 */
  const selectedId = computed<string | null>(() => {
    if (selectedNodeCount.value !== 1 || selectedObjectIds.value.length !== 1) {
      return null
    }
    return selectedObjectIds.value[0] ?? null
  })
  const selectedObject = computed<SceneObject | null>(
    () => objects.value.find((item) => item.id === selectedId.value) ?? null,
  )
  /** 只在单选时给出具体节点，多选时 Gizmo 不显示。 */
  const selection = computed<SceneSelection | null>(() => {
    if (selectedNodeCount.value !== 1) {
      return null
    }
    const group = selectedGroup.value
    if (group) {
      return { kind: 'group', id: group.id }
    }
    const id = selectedId.value
    return id ? { kind: 'object', id } : null
  })
  const canGroupSelection = computed(() => selectedObjectIds.value.length > 0)
  const canRemoveSelected = computed(() => selectedNodeCount.value === 1)
  const canUndo = computed(() => history.value.length > 0)

  /** 深拷贝当前场景，作为下一次修改前的回滚点。 */
  function createHistorySnapshot(): SceneHistorySnapshot {
    return {
      objects: objects.value.map(cloneSceneObject),
      groups: groups.value.map(cloneSceneGroup),
    }
  }

  /** 修改场景前入栈；超过上限时丢弃最早的记录。 */
  function recordHistory(): void {
    const next = [...history.value, createHistorySnapshot()]
    history.value =
      next.length > SCENE_HISTORY_LIMIT ? next.slice(next.length - SCENE_HISTORY_LIMIT) : next
  }

  function clearHistory(): void {
    history.value = []
  }

  /** 撤销最近一次场景修改，并剔除回滚后已不存在的选中节点。 */
  function undo(): boolean {
    const snapshot = history.value.at(-1)
    if (!snapshot) {
      return false
    }
    history.value = history.value.slice(0, -1)
    objects.value = snapshot.objects
    groups.value = snapshot.groups
    selectedObjectIds.value = selectedObjectIds.value.filter((id) => findObject(id) !== undefined)
    selectedGroupIds.value = selectedGroupIds.value.filter((id) => findGroup(id) !== undefined)
    isDirty.value = true
    return true
  }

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
    recordHistory()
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
      selectedGroupIds.value = [parentGroup.id]
      selectedObjectIds.value = []
    } else {
      selectedObjectIds.value = [object.id]
      selectedGroupIds.value = []
    }
    isDirty.value = true
    return object
  }

  function addImportedMesh(assetId: string, name: string): SceneObject | null {
    if (!canAddObject.value || !projectId.value) {
      return null
    }
    recordHistory()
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
      selectedGroupIds.value = [parentGroup.id]
      selectedObjectIds.value = []
    } else {
      selectedObjectIds.value = [object.id]
      selectedGroupIds.value = []
    }
    isDirty.value = true
    return object
  }

  /**
   * 添加内置预设模型。
   *
   * 预设 GLB 由前端静态托管，不依赖项目上传资源，因此不要求项目已保存；
   * 几何已按“底边中心对齐原点”离线处理，这里直接把变换放在场景原点。
   */
  function addPresetObject(presetId: PresetModelId): SceneObject | null {
    const preset = findPresetModel(presetId)
    if (!preset || !canAddObject.value) {
      return null
    }
    recordHistory()
    const parentGroup = selectedGroup.value
    let name = preset.label
    let suffix = 2
    while (objects.value.some((item) => item.name === name)) {
      name = `${preset.label} ${suffix}`
      suffix += 1
    }
    const object: SceneObject = {
      id: createSceneObjectId(),
      name,
      type: 'presetMesh',
      presetId,
      visible: true,
      color: DEFAULT_OBJECT_COLOR,
      transform: placeNewObjectTransform(
        {
          position: createVec3(0, 0, 0),
          rotation: createVec3(0, 0, 0),
          scale: createVec3(1, 1, 1),
        },
        parentGroup,
      ),
      ...(parentGroup ? { groupId: parentGroup.id } : {}),
    }
    objects.value = [...objects.value, object]
    if (parentGroup) {
      selectedGroupIds.value = [parentGroup.id]
      selectedObjectIds.value = []
    } else {
      selectedObjectIds.value = [object.id]
      selectedGroupIds.value = []
    }
    isDirty.value = true
    return object
  }

  function duplicateSelectedObject(): SceneObject | null {
    const source = selectedObject.value
    if (!source || !canAddObject.value) {
      return null
    }
    recordHistory()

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
    selectedGroupIds.value = []
    isDirty.value = true
    return duplicate
  }

  /** 单选：替换整个选择集，并清空组选择。 */
  function selectObject(id: string | null): void {
    selectedObjectIds.value = id !== null && findObject(id) ? [id] : []
    selectedGroupIds.value = []
  }

  /** Ctrl/⌘ + 点击：把节点加入或移出多选集（对象与组可以混选，供批量拖动使用）。 */
  function toggleNodeSelection(node: SceneNodeRef): void {
    if (node.kind === 'object') {
      if (!findObject(node.id)) {
        return
      }
      selectedObjectIds.value = selectedObjectIds.value.includes(node.id)
        ? selectedObjectIds.value.filter((item) => item !== node.id)
        : [...selectedObjectIds.value, node.id]
      return
    }
    if (!findGroup(node.id)) {
      return
    }
    selectedGroupIds.value = selectedGroupIds.value.includes(node.id)
      ? selectedGroupIds.value.filter((item) => item !== node.id)
      : [...selectedGroupIds.value, node.id]
  }

  /** 整体替换选择集：Shift 连选的连续节点已由场景层级按行顺序算好。 */
  function setSelection(nodes: readonly SceneNodeRef[]): void {
    const objectIds: string[] = []
    const groupIds: string[] = []
    for (const node of nodes) {
      if (node.kind === 'object') {
        if (findObject(node.id) && !objectIds.includes(node.id)) {
          objectIds.push(node.id)
        }
        continue
      }
      if (findGroup(node.id) && !groupIds.includes(node.id)) {
        groupIds.push(node.id)
      }
    }
    selectedObjectIds.value = objectIds
    selectedGroupIds.value = groupIds
  }

  /** 选中组：清空对象选择，Gizmo 与属性面板转为编辑组自身。 */
  function selectGroup(id: string | null): void {
    selectedGroupIds.value = id !== null && findGroup(id) ? [id] : []
    selectedObjectIds.value = []
  }

  function clearSelection(): void {
    selectedObjectIds.value = []
    selectedGroupIds.value = []
  }

  /** 新建空组：可以先建组，再把对象放进去。 */
  function addGroup(): SceneGroup | null {
    if (!canAddGroup.value) {
      return null
    }
    recordHistory()
    const group: SceneGroup = {
      id: createSceneObjectId(),
      name: buildGroupName(),
      visible: true,
      transform: createIdentityTransform(),
    }
    groups.value = [...groups.value, group]
    selectedGroupIds.value = [group.id]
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
    recordHistory()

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

    selectedGroupIds.value = [group.id]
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
    recordHistory()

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
    selectedGroupIds.value = selectedGroupIds.value.filter((id) => id !== targetId)
    selectedObjectIds.value = members.length > 0 ? [members[0]!.id] : []
    isDirty.value = true
    return true
  }

  /**
   * 级联删除组：组本身、所有子组以及它们的成员对象一并移除。
   * 属于危险操作，调用方必须先二次确认。
   */
  function deleteGroup(groupId: string): boolean {
    if (!findGroup(groupId)) {
      return false
    }
    recordHistory()
    const removedGroupIds = collectGroupSubtreeIds(groups.value, groupId)
    const removedObjectIds = new Set(
      objects.value
        .filter((object) => object.groupId !== undefined && removedGroupIds.has(object.groupId))
        .map((object) => object.id),
    )

    groups.value = groups.value.filter((group) => !removedGroupIds.has(group.id))
    objects.value = objects.value.filter((object) => !removedObjectIds.has(object.id))
    selectedGroupIds.value = selectedGroupIds.value.filter((id) => !removedGroupIds.has(id))
    selectedObjectIds.value = selectedObjectIds.value.filter((id) => !removedObjectIds.has(id))
    isDirty.value = true
    return true
  }

  /**
   * 批量移动：一次拖拽可能带上多选里的对象与组（Ctrl/Shift 多选后整体拖动）。
   *
   * 先剔除“祖先组也在同一批里”的节点（父组移动会自动带上后代），
   * 再整体校验目标父组、自身/后代与嵌套层数，任一项非法则整批放弃；
   * 全部通过后按世界变换换算成目标父组下的局部变换，视图位置保持不变。
   */
  function moveNodesToGroup(nodes: readonly SceneNodeRef[], parentGroupId: string | null): boolean {
    const parentGroup = parentGroupId !== null ? findGroup(parentGroupId) : undefined
    if (parentGroupId !== null && !parentGroup) {
      return false
    }

    const movable = pruneNestedNodes(nodes, groups.value, objects.value).filter(
      (node) => getNodeParentGroupId(node, groups.value, objects.value) !== parentGroupId,
    )
    if (movable.length === 0) {
      return false
    }
    const isValid = movable.every((node) => {
      if (node.kind === 'object') {
        return findObject(node.id) !== undefined
      }
      return findGroup(node.id) !== undefined && canNestGroup(groups.value, node.id, parentGroupId)
    })
    if (!isValid) {
      return false
    }

    recordHistory()
    const parentWorld = parentGroup
      ? getGroupWorldTransform(parentGroup, groups.value)
      : createIdentityTransform()
    const objectLocals = new Map<string, Transform>()
    const groupLocals = new Map<string, Transform>()
    for (const node of movable) {
      if (node.kind === 'object') {
        const object = findObject(node.id)
        if (object) {
          objectLocals.set(
            object.id,
            clampSceneTransform(
              toLocalTransform(getObjectWorldTransform(object, groups.value), parentWorld),
            ),
          )
        }
        continue
      }
      const group = findGroup(node.id)
      if (group) {
        groupLocals.set(
          group.id,
          clampSceneTransform(
            toLocalTransform(getGroupWorldTransform(group, groups.value), parentWorld),
          ),
        )
      }
    }

    if (objectLocals.size > 0) {
      objects.value = objects.value.map((item) => {
        const local = objectLocals.get(item.id)
        if (!local) {
          return item
        }
        return parentGroup
          ? { ...item, groupId: parentGroup.id, transform: local }
          : { ...detachFromGroup(item), transform: local }
      })
    }
    if (groupLocals.size > 0) {
      groups.value = groups.value.map((item) => {
        const local = groupLocals.get(item.id)
        if (!local) {
          return item
        }
        if (!parentGroup) {
          const { parentGroupId: _removedParentId, ...rest } = item
          return { ...rest, transform: local }
        }
        return { ...item, parentGroupId: parentGroup.id, transform: local }
      })
    }
    isDirty.value = true
    return true
  }

  function renameGroup(id: string, name: string): void {
    const group = findGroup(id)
    const nextName = name.trim()
    if (!group || nextName === '' || nextName === group.name) {
      return
    }
    recordHistory()
    group.name = nextName
    isDirty.value = true
  }

  function setGroupVisible(id: string, visible: boolean): void {
    const group = findGroup(id)
    if (!group || group.visible === visible) {
      return
    }
    recordHistory()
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
    recordHistory()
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
    recordHistory()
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
    recordHistory()
    object.name = nextName
    isDirty.value = true
  }

  function setObjectVisible(id: string, visible: boolean): void {
    const object = findObject(id)
    if (!object || object.visible === visible) {
      return
    }
    recordHistory()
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
    recordHistory()
    object.color = color
    isDirty.value = true
  }

  function setGeometryParameter(id: string, key: GeometryParameterKey, value: number): void {
    const object = findObject(id)
    if (!object || !isPrimitiveType(object.type) || !Number.isFinite(value)) {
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
    recordHistory()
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
    recordHistory()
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
    recordHistory()
    object.transform[group] = { ...object.transform[group], [axis]: nextValue }
    isDirty.value = true
  }

  function removeObject(id: string): void {
    if (!findObject(id)) {
      return
    }
    recordHistory()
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
    clearHistory()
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
    clearHistory()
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
    clearHistory()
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
    canUndo,
    undo,
    selectedId,
    selectedObjectIds,
    selectedGroupIds,
    selectedGroupId,
    selectedGroup,
    selectedNodeCount,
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
    addPresetObject,
    duplicateSelectedObject,
    selectObject,
    toggleNodeSelection,
    setSelection,
    selectGroup,
    clearSelection,
    addGroup,
    groupSelectedObjects,
    ungroup,
    deleteGroup,
    moveNodesToGroup,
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
