import { useEventListener } from '@vueuse/core'
import { useProjectStore } from '@/stores/use-project-store'
import { useAuthStore } from '@/stores/use-auth-store'
import { DUPLICATE_SHORTCUT_KEY, TRANSFORM_SHORTCUT_MODES } from '@/pages/workspace/constant'
import type { WorkspaceShortcutOptions } from '@/pages/workspace/types'

/** 输入类元素聚焦时不抢占快捷键。 */
const EDITABLE_SELECTOR = 'input, textarea, select, [contenteditable="true"]'

/**
 * 工作区快捷键：Ctrl/⌘ + D 复制选中对象，G/R/S 切换变换模式。
 * 事件监听在组件卸载时由 `useEventListener` 自动释放。
 */
export function useWorkspaceShortcuts(options: WorkspaceShortcutOptions): void {
  const store = useProjectStore()
  const authStore = useAuthStore()

  function handleKeydown(event: KeyboardEvent): void {
    if (authStore.status !== 'authenticated' || !store.selectedId || event.altKey) {
      return
    }
    const target = event.target
    if (target instanceof HTMLElement && target.closest(EDITABLE_SELECTOR)) {
      return
    }

    const hasCommandModifier = event.ctrlKey || event.metaKey
    if (hasCommandModifier && event.key.toLowerCase() === DUPLICATE_SHORTCUT_KEY) {
      event.preventDefault()
      options.onDuplicate()
      return
    }
    if (hasCommandModifier || !store.selectedObject?.visible) {
      return
    }

    const mode = TRANSFORM_SHORTCUT_MODES[event.key.toLowerCase()]
    if (mode) {
      event.preventDefault()
      options.transformMode.value = mode
    }
  }

  useEventListener(window, 'keydown', handleKeydown)
}
