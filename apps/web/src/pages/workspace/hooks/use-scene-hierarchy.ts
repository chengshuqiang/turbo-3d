import { computed, ref } from 'vue'
import { GROUP_MAX_DEPTH } from '@3d-studio/shared'
import type { SceneGroup, SceneObject } from '@3d-studio/shared'
import type {
  SceneHierarchyApi,
  SceneHierarchyOptions,
  SceneHierarchyRow,
} from '@/pages/workspace/types'
import type { SceneNodeRef } from '@/types'
import { getGroupDepth, getGroupSubtreeHeight, isDescendantGroup } from '@/utils/group'

/**
 * 场景层级钩子：把组与对象整理成带深度的**扁平行**，并维护折叠与拖拽状态。
 *
 * 扁平结构让“组 → 子组 → 成员对象”的任意嵌套都能顺序渲染，
 * 拖拽校验（不能拖进自身子树、不能超过嵌套上限）也集中在这里，组件只负责展示。
 */
export function useSceneHierarchy(options: SceneHierarchyOptions): SceneHierarchyApi {
  const collapsedGroupIds = ref<string[]>([])
  const dragging = ref<SceneNodeRef | null>(null)
  const dropTargetGroupId = ref<string | null>(null)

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

  function beginDrag(node: SceneNodeRef): void {
    dragging.value = node
    dropTargetGroupId.value = null
  }

  function endDrag(): void {
    dragging.value = null
    dropTargetGroupId.value = null
  }

  /** 只有合法的放置目标才高亮，非法目标保持无反馈。 */
  function canDropInto(groupId: string | null): boolean {
    const node = dragging.value
    if (!node) {
      return false
    }
    const groups = options.groups()

    if (groupId === null) {
      if (node.kind === 'group') {
        return groups.some((group) => group.id === node.id && group.parentGroupId !== undefined)
      }
      return options
        .objects()
        .some((object) => object.id === node.id && object.groupId !== undefined)
    }

    if (!groups.some((group) => group.id === groupId)) {
      return false
    }
    if (node.kind === 'object') {
      const object = options.objects().find((item) => item.id === node.id)
      return Boolean(object && object.groupId !== groupId)
    }

    const movingGroup = groups.find((group) => group.id === node.id)
    if (!movingGroup || movingGroup.parentGroupId === groupId) {
      return false
    }
    if (node.id === groupId || isDescendantGroup(groups, groupId, node.id)) {
      return false
    }
    const deepest = getGroupDepth(groups, groupId) + getGroupSubtreeHeight(groups, node.id) + 1
    return deepest <= GROUP_MAX_DEPTH
  }

  function setDropTarget(groupId: string | null): void {
    dropTargetGroupId.value = canDropInto(groupId) ? groupId : null
  }

  return {
    rows,
    dragging,
    dropTargetGroupId,
    isCollapsed,
    toggleCollapsed,
    revealGroup,
    beginDrag,
    endDrag,
    setDropTarget,
    canDropInto,
  }
}
