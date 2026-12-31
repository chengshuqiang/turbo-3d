import { ElMessageBox } from 'element-plus'
import { useProjectStore } from '@/stores/use-project-store'

/**
 * 未保存修改确认：编辑页与首页共用。
 * 有未保存修改时先弹确认，避免新建、载入或离开编辑页导致作品丢失。
 */
export function useUnsavedChangesConfirm(): {
  confirmDiscardChanges: (actionLabel: string) => Promise<boolean>
} {
  const store = useProjectStore()

  async function confirmDiscardChanges(actionLabel: string): Promise<boolean> {
    if (!store.isDirty) {
      return true
    }
    try {
      await ElMessageBox.confirm(
        `当前场景有未保存的修改，${actionLabel}会丢失这些修改。是否继续？`,
        '未保存的修改',
        { type: 'warning', confirmButtonText: '继续', cancelButtonText: '取消' },
      )
      return true
    } catch {
      return false
    }
  }

  return { confirmDiscardChanges }
}
