import { onMounted, ref } from 'vue'
import type { WebglSupportState } from '@/types'

const WEBGL_CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  failIfMajorPerformanceCaveat: false,
}

/** 实际尝试创建上下文，而不是只依赖 UA 判断。 */
function detectWebgl(): boolean {
  try {
    const canvas = document.createElement('canvas')
    const context =
      canvas.getContext('webgl2', WEBGL_CONTEXT_ATTRIBUTES) ??
      canvas.getContext('webgl', WEBGL_CONTEXT_ATTRIBUTES)
    if (!context) {
      return false
    }
    const loseContextExtension = context.getExtension('WEBGL_lose_context')
    loseContextExtension?.loseContext()
    return true
  } catch {
    return false
  }
}

/** 检测当前浏览器能否创建 WebGL 上下文，用于渲染不可用时的降级提示。 */
export function useWebglSupport(): WebglSupportState {
  const isSupported = ref(true)
  const isChecking = ref(true)

  onMounted(() => {
    isSupported.value = detectWebgl()
    isChecking.value = false
  })

  return { isSupported, isChecking }
}
