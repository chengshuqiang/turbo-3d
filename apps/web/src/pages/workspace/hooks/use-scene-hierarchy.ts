import { computed, ref } from 'vue'
import type { SceneGroup, SceneObject } from '@3d-studio/shared'
import type {
  SceneHierarchyApi,
  SceneHierarchyOptions,
  SceneHierarchyRow,
} from '@/pages/workspace/types'
import type { SceneNodeRef } from '@/types'
import { canNestGroup, getNodeParentGroupId, pruneNestedNodes } from '@/utils/group'

/**
 * 场景层级钩子：把组与对象整理成带深度的**扁平行**，并维护折叠、选择与拖拽状态。
 *
 * 扁平结构让“组 → 子组 → 成员对象”的任意嵌套都能顺序渲染，
 * Shift 连选也直接按行顺序取区间；拖拽校验（不能拖进自身子树、不能超过嵌套上限）同样收敛在这里。
 */
export function useSceneHierarchy(options: SceneHierarchyOptions): SceneHierarchyApi {
  const collapsedGroupIds = ref<string[]>([])
  const draggingNodes = ref<SceneNodeRef[]>([])
  const dropTargetGroupId = ref<string | null>(null)
  /** Shift 连选的锚点：最近一次单击 / Ctrl 点击的节点。 */
  const anchorNode = ref<SceneNodeRef | null>(null)

  const rows = computed<SceneHierarchyRow[]>(() => {
    const groups = options.groups()
    const objects = options.objects()
    const groupIds = new Set(groups.map((group) => group.id))

    const childGroups = new Map<string | null, SceneGroup[]>()
    for (const group of groups) {
      const parentId =
        group.parentGroupId && groupIds.has(group.parentGroupId) ? group.parentGroupId : null
      const siblings = childGroups.get(parentId) ?? []
      siblings.push(group)
      childGroups.set(parentId, siblings)
    }

    const groupMembers = new Map<string | null, SceneObject[]>()
    for (const object of objects) {
      const groupId = object.groupId && groupIds.has(object.groupId) ? object.groupId : null
      const siblings = groupMembers.get(groupId) ?? []
      siblings.push(object)
      groupMembers.set(groupId, siblings)
    }

    const result: SceneHierarchyRow[] = []
    const visited = new Set<string>()
    const appendGroup = (group: SceneGroup, depth: number): void => {
      if (visited.has(group.id)) {
        return
      }
      visited.add(group.id)
      const nested = childGroups.get(group.id) ?? []
      const owned = groupMembers.get(group.id) ?? []
      result.push({
        kind: 'group',
        group,
        depth,
        objectCount: owned.length,
        childGroupCount: nested.length,
      })
      if (isCollapsed(group.id)) {
        return
      }
      for (const child of nested) {
        appendGroup(child, depth + 1)
      }
      for (const object of owned) {
        result.push({ kind: 'object', object, depth: depth + 1 })
      }
    }

    for (const group of childGroups.get(null) ?? []) {
      appendGroup(group, 0)
    }
    for (const object of groupMembers.get(null) ?? []) {
      result.push({ kind: 'object', object, depth: 0 })
    }
    return result
  })

  function isCollapsed(groupId: string): boolean {
    return collapsedGroupIds.value.includes(groupId)
  }

  function toggleCollapsed(groupId: string): void {
    collapsedGroupIds.value = isCollapsed(groupId)
      ? collapsedGroupIds.value.filter((id) => id !== groupId)
      : [...collapsedGroupIds.value, groupId]
  }

  /** 展开目标组及其所有祖先，避免拖入后条目被折叠隐藏。 */
  function revealGroup(groupId: string): void {
    const groups = options.groups()
    const expanded = new Set<string>()
    let current: string | undefined = groupId
    while (current !== undefined && !expanded.has(current)) {
      expanded.add(current)
      current = groups.find((group) => group.id === current)?.parentGroupId
    }
    collapsedGroupIds.value = collapsedGroupIds.value.filter((id) => !expanded.has(id))
  }

  function isSameNode(left: SceneNodeRef, right: SceneNodeRef): boolean {
    return left.kind === right.kind && left.id === right.id
  }

  /** 按扁平行顺序取锚点到目标之间的连续节点（含组与对象）。 */
  function resolveRange(node: SceneNodeRef): SceneNodeRef[] {
    const list = rows.value.map<SceneNodeRef>((row) =>
      row.kind === 'group'
        ? { kind: 'group', id: row.group.id }
        : { kind: 'object', id: row.object.id },
    )
    const targetIndex = list.findIndex((item) => isSameNode(item, node))
    const anchor = anchorNode.value
    const anchorIndex = anchor ? list.findIndex((item) => isSameNode(item, anchor)) : -1
    if (targetIndex < 0 || anchorIndex < 0) {
      return [node]
    }
    const start = Math.min(anchorIndex, targetIndex)
    const end = Math.max(anchorIndex, targetIndex)
    return list.slice(start, end + 1)
  }

  function resolveSelection(node: SceneNodeRef, event: MouseEvent): SceneNodeRef[] {
    if (event.shiftKey) {
      return resolveRange(node)
    }
    anchorNode.value = node
    if (event.ctrlKey || event.metaKey) {
      const current = options.selectedNodes()
      return current.some((item) => isSameNode(item, node))
        ? current.filter((item) => !isSameNode(item, node))
        : [...current, node]
    }
    return [node]
  }

  /** 拖拽整批选中项；拖到未选中的节点上时只移动该节点。 */
  function beginDrag(node: SceneNodeRef): void {
    const selected = options.selectedNodes()
    const isSelected = selected.some((item) => isSameNode(item, node))
    draggingNodes.value = isSelected ? selected : [node]
    dropTargetGroupId.value = null
  }

  function endDrag(): void {
    draggingNodes.value = []
    dropTargetGroupId.value = null
  }

  /** 只有合法的放置目标才高亮，非法目标保持无反馈。 */
  function canDropInto(groupId: string | null): boolean {
    if (draggingNodes.value.length === 0) {
      return false
    }
    const groups = options.groups()
    const objects = options.objects()
    const nodes = pruneNestedNodes(draggingNodes.value, groups, objects)
    const moving = nodes.filter((node) => getNodeParentGroupId(node, groups, objects) !== groupId)
    if (moving.length === 0) {
      return false
    }
    if (groupId === null) {
      return true
    }
    if (!groups.some((group) => group.id === groupId)) {
      return false
    }
    return moving.every((node) => {
      if (node.kind === 'object') {
        return objects.some((object) => object.id === node.id)
      }
      return groups.some((group) => group.id === node.id) && canNestGroup(groups, node.id, groupId)
    })
  }

  function setDropTarget(groupId: string | null): void {
    dropTargetGroupId.value = canDropInto(groupId) ? groupId : null
  }

  return {
    rows,
    draggingNodes,
    dropTargetGroupId,
    isCollapsed,
    toggleCollapsed,
    revealGroup,
    resolveSelection,
    beginDrag,
    endDrag,
    setDropTarget,
    canDropInto,
  }
}
