import { useEventListener } from '@vueuse/core'
import { useProjectStore } from '@/stores/use-project-store'
import { useAuthStore } from '@/stores/use-auth-store'
import {
  DUPLICATE_SHORTCUT_KEY,
  GROUP_SHORTCUT_KEY,
  TRANSFORM_SHORTCUT_MODES,
  UNDO_SHORTCUT_KEY,
} from '@/pages/workspace/constant'
import type { WorkspaceShortcutOptions } from '@/pages/workspace/types'

/** 输入类元素聚焦时不抢占快捷键。 */
const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"]'

/**
 * 工作区快捷键：
 * - `Ctrl/⌘ + Z` 撤销最近一次场景修改；
 * - `Ctrl/⌘ + D` 复制选中对象；
 * - `Ctrl/⌘ + G` 把选中的对象合入新组，`Ctrl/⌘ + Shift + G` 解散选中的组；
 * - `G/R/S` 切换移动、旋转、缩放。
 * 事件监听在组件卸载时由 `useEventListener` 自动释放。
 */
export function useWorkspaceShortcuts(options: WorkspaceShortcutOptions): void {
  const store = useProjectStore()
  const authStore = useAuthStore()

  function handleKeydown(event: KeyboardEvent): void {
    if (authStore.status !== 'authenticated' || event.altKey) {
      return
    }
    const target = event.target
    if (target instanceof HTMLElement && target.closest(EDITABLE_SELECTOR)) {
      return
    }

    const hasCommandModifier = event.ctrlKey || event.metaKey
    const key = event.key.toLowerCase()

    if (hasCommandModifier && !event.shiftKey && key === UNDO_SHORTCUT_KEY && store.canUndo) {
      event.preventDefault()
      store.undo()
      return
    }
    if (hasCommandModifier && key === DUPLICATE_SHORTCUT_KEY && store.selectedId) {
      event.preventDefault()
      options.onDuplicate()
      return
    }
    if (hasCommandModifier && key === GROUP_SHORTCUT_KEY) {
      const isUngroup = event.shiftKey
      if (isUngroup ? options.canUngroup() : options.canGroup()) {
        event.preventDefault()
        if (isUngroup) {
          options.onUngroup()
        } else {
          options.onGroup()
        }
      }
      return
    }
    if (hasCommandModifier || !store.selectedObject?.visible) {
      return
    }

    const mode = TRANSFORM_SHORTCUT_MODES[key]
    if (mode) {
      event.preventDefault()
      options.transformMode.value = mode
    }
  }

  useEventListener(window, 'keydown', handleKeydown)
}
