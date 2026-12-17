import { ElMessage } from 'element-plus'
import type { GeometryParameterKey, PrimitiveType, SceneGroup, Transform } from '@3d-studio/shared'
import { useProjectStore } from '@/stores/use-project-store'
import type { AxisKey, SceneNodeRef, SceneSelection, TransformGroup } from '@/types'
import {
  MESSAGE_DISMISS_MS,
  MESSAGE_GROUP_DISBANDED,
  MESSAGE_GROUP_LIMIT_REACHED,
  MESSAGE_GROUP_SELECTION_REQUIRED,
  MESSAGE_OBJECT_LIMIT_REACHED,
} from '@/constant'
import type { SceneEditingApi } from '@/pages/workspace/types'

/**
 * 场景对象编辑钩子：把组件事件转成 Pinia 动作，并在达到上限时统一提示。
 * 状态仍由 `useProjectStore` 持有，组件不复制任何业务状态。
 */
export function useSceneEditing(): SceneEditingApi {
  const store = useProjectStore()

  function notifyWarning(message: string): void {
    ElMessage({ type: 'warning', message, duration: MESSAGE_DISMISS_MS })
  }

  function addObject(type: PrimitiveType): void {
    if (!store.addObject(type)) {
      notifyWarning(MESSAGE_OBJECT_LIMIT_REACHED)
    }
  }

  function duplicateSelected(): void {
    if (!store.duplicateSelectedObject()) {
      notifyWarning(MESSAGE_OBJECT_LIMIT_REACHED)
    }
  }

  /** 资源加载失败的对象无法参与渲染，移除并提示原因。 */
  function handleAssetError(id: string, message: string): void {
    store.removeObject(id)
    ElMessage.error(message)
  }

  function select(id: string | null): void {
    store.selectObject(id)
  }

  function toggleSelect(id: string): void {
    store.toggleObjectSelection(id)
  }

  function rangeSelect(id: string): void {
    store.selectObjectRange(id)
  }

  function selectGroup(id: string | null): void {
    store.selectGroup(id)
  }

  function rename(id: string, name: string): void {
    store.renameObject(id, name)
  }

  function updateTransform(id: string, group: TransformGroup, axis: AxisKey, value: number): void {
    store.updateTransformAxis(id, group, axis, value)
  }

  function setColor(id: string, color: string): void {
    store.setObjectColor(id, color)
  }

  function setGeometryParameter(id: string, key: GeometryParameterKey, value: number): void {
    store.setGeometryParameter(id, key, value)
  }

  function commitTransform(selection: SceneSelection, transform: Transform): void {
    store.setSceneTransform(selection, transform)
  }

  function setVisible(id: string, visible: boolean): void {
    store.setObjectVisible(id, visible)
  }

  function toggleVisible(id: string): void {
    store.toggleObjectVisible(id)
  }

  function removeObject(id: string): void {
    store.removeObject(id)
  }

  function addGroup(): void {
    const group: SceneGroup | null = store.addGroup()
    if (!group) {
      notifyWarning(MESSAGE_GROUP_LIMIT_REACHED)
    }
  }

  function groupSelection(): void {
    if (!store.canGroupSelection) {
      notifyWarning(MESSAGE_GROUP_SELECTION_REQUIRED)
      return
    }
    if (!store.groupSelectedObjects()) {
      notifyWarning(MESSAGE_GROUP_LIMIT_REACHED)
    }
  }

  function ungroupSelection(groupId?: string): void {
    if (store.ungroup(groupId ?? null)) {
      ElMessage({ type: 'info', message: MESSAGE_GROUP_DISBANDED, duration: MESSAGE_DISMISS_MS })
    }
  }

  /** 拖拽调整归属：对象或组移入目标组（null 为根级），非法移动由 store 拒绝。 */
  function moveNode(node: SceneNodeRef, parentGroupId: string | null): void {
    store.moveNodeToGroup(node, parentGroupId)
  }

  function renameGroup(id: string, name: string): void {
    store.renameGroup(id, name)
  }

  function updateGroupTransform(
    id: string,
    group: TransformGroup,
    axis: AxisKey,
    value: number,
  ): void {
    store.updateGroupTransformAxis(id, group, axis, value)
  }

  function setGroupVisible(id: string, visible: boolean): void {
    store.setGroupVisible(id, visible)
  }

  function toggleGroupVisible(id: string): void {
    store.toggleGroupVisible(id)
  }

  return {
    addObject,
    duplicateSelected,
    select,
    toggleSelect,
    rangeSelect,
    selectGroup,
    rename,
    updateTransform,
    setColor,
    setGeometryParameter,
    commitTransform,
    setVisible,
    toggleVisible,
    removeObject,
    addGroup,
    groupSelection,
    ungroupSelection,
    moveNode,
    renameGroup,
    updateGroupTransform,
    setGroupVisible,
    toggleGroupVisible,
    handleAssetError,
  }
}
