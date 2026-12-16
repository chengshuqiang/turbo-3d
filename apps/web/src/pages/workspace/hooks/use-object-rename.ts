import { nextTick, ref } from 'vue'
import type { SceneObject } from '@3d-studio/shared'
import type { ObjectRenameApi, ObjectRenameOptions } from '@/pages/workspace/types'

/**
 * 对象列表重命名钩子：维护“正在编辑的 id + 草稿名称”，提交时由页面转成 store 动作。
 */
export function useObjectRename(options: ObjectRenameOptions): ObjectRenameApi {
  const editingId = ref<string | null>(null)
  const draftName = ref('')
  const nameInputRef = ref<{ focus: () => void } | null>(null)

  /**
   * v-for 中不能使用字符串 ref（Vue 会收集为数组），这里用函数式 ref
   * 只保留当前正在编辑的输入框实例。
   */
  function setNameInputRef(instance: unknown): void {
    nameInputRef.value = instance as { focus: () => void } | null
  }

  async function startRename(object: SceneObject): Promise<void> {
    editingId.value = object.id
    draftName.value = object.name
    await nextTick()
    nameInputRef.value?.focus()
  }

  function commitRename(): void {
    if (!editingId.value) {
      return
    }
    const targetId = editingId.value
    editingId.value = null
    options.onRename(targetId, draftName.value)
  }

  function cancelRename(): void {
    editingId.value = null
  }

  return { editingId, draftName, setNameInputRef, startRename, commitRename, cancelRename }
}
