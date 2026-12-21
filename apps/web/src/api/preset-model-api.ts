import { findPresetModel } from '@3d-studio/shared'

/**
 * 读取内置预设模型的 GLB。
 *
 * 预设模型是随前端一起发布的静态文件，不属于任何项目的上传资源，
 * 因此直接用浏览器 fetch 读取 `public/` 下的路径，不经过业务 API。
 */
export async function fetchPresetModel(presetId: string): Promise<ArrayBuffer> {
  const preset = findPresetModel(presetId)
  if (!preset) {
    throw new Error('未知的预设模型')
  }
  const baseUrl = import.meta.env.BASE_URL.replace(/\/$/, '')
  const response = await fetch(`${baseUrl}${preset.url}`)
  if (!response.ok) {
    throw new Error(`预设模型加载失败（HTTP ${response.status}）`)
  }
  return response.arrayBuffer()
}
