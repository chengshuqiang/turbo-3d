import { ElMessage } from 'element-plus'
import { MESSAGE_DISMISS_MS } from '@/constant'

/** 统一的成功 / 失败提示：关闭时间与是否可手动关闭保持一致。 */
export function showSuccess(message: string): void {
  ElMessage({ type: 'success', message, duration: MESSAGE_DISMISS_MS })
}

export function showError(message: string): void {
  ElMessage({ type: 'error', message, duration: MESSAGE_DISMISS_MS, showClose: true })
}
