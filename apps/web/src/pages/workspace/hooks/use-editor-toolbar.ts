import { PRIMITIVE_TYPES } from '@3d-studio/shared'
import type { PrimitiveType } from '@3d-studio/shared'
import type { EditorToolbarApi, EditorToolbarOptions } from '@/pages/workspace/types'

/**
 * 建模工具栏钩子：把下拉命令、文件选择转换成页面事件。
 * 工具栏本身不发起请求，导入流程由 `useGlbTransfer` 承担。
 */
export function useEditorToolbar(options: EditorToolbarOptions): EditorToolbarApi {
  const primitiveTypesByCommand = new Map<string, PrimitiveType>(
    PRIMITIVE_TYPES.map((type) => [type, type]),
  )

  function handleFileChange(event: Event): void {
    const input = event.target
    if (!(input instanceof HTMLInputElement)) {
      return
    }
    const file = input.files?.[0]
    if (file) {
      options.onImportFile(file)
    }
    input.value = ''
  }

  function handleAddCommand(command: string | number | object): void {
    if (typeof command !== 'string') {
      return
    }
    const type = primitiveTypesByCommand.get(command)
    if (type) {
      options.onAdd(type)
    }
  }

  return { handleFileChange, handleAddCommand }
}
