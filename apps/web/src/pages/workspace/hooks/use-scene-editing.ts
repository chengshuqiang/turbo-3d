import { ElMessage, ElMessageBox } from 'element-plus'
import type {
  GeometryParameterKey,
  PresetModelId,
  PrimitiveType,
  SceneGroup,
  Transform,
} from '@3d-studio/shared'
import { useProjectStore } from '@/stores/use-project-store'
import type { AxisKey, SceneNodeRef, SceneSelection, TransformGroup } from '@/types'
import {
  GROUP_DELETE_CONFIRM_BUTTON,
  GROUP_DELETE_CONFIRM_CANCEL,
  GROUP_DELETE_CONFIRM_TITLE,
  MESSAGE_DISMISS_MS,
  MESSAGE_GROUP_DELETED,
  MESSAGE_GROUP_DELETE_EMPTY,
  MESSAGE_GROUP_DELETE_PREFIX,
  MESSAGE_GROUP_DELETE_SUFFIX,
  MESSAGE_GROUP_DISBANDED,
  MESSAGE_GROUP_LIMIT_REACHED,
  MESSAGE_GROUP_SELECTION_REQUIRED,
  MESSAGE_OBJECT_LIMIT_REACHED,
} from '@/constant'
import { countGroupContents } from '@/utils/group'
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

  /** 添加内置预设模型；预设文件随前端发布，无需项目已保存。 */
  function addPreset(presetId: PresetModelId): void {
    if (!store.addPresetObject(presetId)) {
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

  /** 层级里的批量选择（Ctrl/⌘ 多选、Shift 连选）整体替换选择集。 */
  function setSelection(nodes: SceneNodeRef[]): void {
    store.setSelection(nodes)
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

  /**
   * 删除组（含内容）：先弹确认框并说明会被级联删除的模型与子组数量，
   * 用户确认后才真正移除，取消则保持原状。
   */
  async function confirmDeleteGroup(groupId: string): Promise<void> {
    const { objectCount, groupCount } = countGroupContents(store.groups, store.objects, groupId)
    const detail =
      objectCount === 0 && groupCount === 0
        ? MESSAGE_GROUP_DELETE_EMPTY
        : `${MESSAGE_GROUP_DELETE_PREFIX} ${objectCount} 个模型与 ${groupCount} 个子组，${MESSAGE_GROUP_DELETE_SUFFIX}`
    try {
      await ElMessageBox.confirm(detail, GROUP_DELETE_CONFIRM_TITLE, {
        type: 'warning',
        confirmButtonText: GROUP_DELETE_CONFIRM_BUTTON,
        cancelButtonText: GROUP_DELETE_CONFIRM_CANCEL,
        confirmButtonClass: 'el-button--danger',
      })
    } catch {
      return
    }
    if (store.deleteGroup(groupId)) {
      ElMessage({ type: 'success', message: MESSAGE_GROUP_DELETED, duration: MESSAGE_DISMISS_MS })
    }
  }

  function deleteGroup(groupId: string): void {
    void confirmDeleteGroup(groupId)
  }

  /** 拖拽调整归属：整批选中项移入目标组（null 为根级），非法移动由 store 拒绝。 */
  function moveNodes(nodes: SceneNodeRef[], parentGroupId: string | null): void {
    store.moveNodesToGroup(nodes, parentGroupId)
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

  /** 撤销最近一次场景修改（Ctrl/⌘ + Z 与工具栏按钮共用）。 */
  function undoScene(): void {
    store.undo()
  }

  return {
    addObject,
    addPreset,
    duplicateSelected,
    select,
    setSelection,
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
    deleteGroup,
    moveNodes,
    renameGroup,
    updateGroupTransform,
    setGroupVisible,
    toggleGroupVisible,
    handleAssetError,
    undoScene,
  }
}
