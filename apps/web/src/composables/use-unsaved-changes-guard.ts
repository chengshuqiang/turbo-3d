import { useEventListener } from '@vueuse/core'
import type { Ref } from 'vue'

/**
 * 存在未保存修改时，浏览器刷新/关闭前给出提示，避免误丢作品。
 * 提示文案由浏览器控制（自定义文案已被现代浏览器忽略）。
 */
export function useUnsavedChangesGuard(isDirty: Ref<boolean>): void {
  useEventListener(window, 'beforeunload', (event: BeforeUnloadEvent) => {
    if (!isDirty.value) {
      return
    }
    event.preventDefault()
    event.returnValue = ''
  })
}
