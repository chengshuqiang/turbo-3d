import { ref, watch } from 'vue'
import type { Vec3 } from '@3d-studio/shared'
import type { TransformGroup } from '@/types'
import { AXIS_KEYS } from '@/pages/workspace/constant'
import type { GroupEditorApi, GroupEditorOptions } from '@/pages/workspace/types'

/**
 * 属性面板中的组编辑钩子：组名草稿、可见性与逐轴变换提交。
 * 与对象属性编辑保持一致：组件只绑定模板，写操作通过回调交给页面。
 */
export function useGroupEditor(options: GroupEditorOptions): GroupEditorApi {
  const nameDraft = ref('')

  watch(
    () => options.group()?.name ?? '',
    (name) => {
      nameDraft.value = name
    },
    { immediate: true },
  )

  function commitName(): void {
    const target = options.group()
    if (!target) {
      return
    }
    if (nameDraft.value.trim() === '') {
      nameDraft.value = target.name
      return
    }
    options.onRename(target.id, nameDraft.value)
  }

  function handleVisibleChange(value: string | number | boolean): void {
    const target = options.group()
    if (target) {
      options.onVisible(target.id, Boolean(value))
    }
  }

  function handleVectorUpdate(group: TransformGroup, next: Vec3): void {
    const target = options.group()
    if (!target) {
      return
    }
    const current = target.transform[group]
    for (const axis of AXIS_KEYS) {
      if (next[axis] !== current[axis]) {
        options.onTransform(target.id, group, axis, next[axis])
      }
    }
  }

  function handleUngroup(): void {
    const target = options.group()
    if (target) {
      options.onUngroup(target.id)
    }
  }

  /** 删除组会级联移除组内模型，确认流程由页面钩子统一处理。 */
  function handleDeleteGroup(): void {
    const target = options.group()
    if (target) {
      options.onDelete(target.id)
    }
  }

  return {
    nameDraft,
    commitName,
    handleVisibleChange,
    handleVectorUpdate,
    handleUngroup,
    handleDeleteGroup,
  }
}
