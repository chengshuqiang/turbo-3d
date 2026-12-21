import { PRESET_MODELS, PRIMITIVE_TYPES } from '@3d-studio/shared'
import type { PresetModelId, PrimitiveType } from '@3d-studio/shared'
import { PRESET_COMMAND_PREFIX } from '@/pages/workspace/constant'
import type { EditorToolbarApi, EditorToolbarOptions } from '@/pages/workspace/types'

/**
 * 建模工具栏钩子：把下拉命令、文件选择转换成页面事件。
 * 工具栏本身不发起请求，导入流程由 `useGlbTransfer` 承担。
 */
export function useEditorToolbar(options: EditorToolbarOptions): EditorToolbarApi {
  const primitiveTypesByCommand = new Map<string, PrimitiveType>(
    PRIMITIVE_TYPES.map((type) => [type, type]),
  )
  const presetIdsByCommand = new Map<string, PresetModelId>(
    PRESET_MODELS.map((preset) => [`${PRESET_COMMAND_PREFIX}${preset.id}`, preset.id]),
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
    const presetId = presetIdsByCommand.get(command)
    if (presetId) {
      options.onAddPreset(presetId)
      return
    }
    const type = primitiveTypesByCommand.get(command)
    if (type) {
      options.onAdd(type)
    }
  }

  return { handleFileChange, handleAddCommand }
}
