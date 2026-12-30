import { ERROR_ID_HASH_SEED, MAX_STACK_FRAME_LENGTH } from '../constants.ts'
import type { MonitorCategory, MonitorError } from '../types/event.ts'
import { hashSignals } from './hash.ts'

/**
 * 错误唯一 ID：分类 + 错误名 + 归一化消息 + 堆栈首帧的 16 位散列。
 * 加入首帧后，同一消息在不同调用位置会被区分开，更贴近 Sentry fingerprint 语义。
 * 客户端用它做会话级去重，服务端用同一字段聚合相同错误。
 */
export function createErrorId(category: MonitorCategory, error: MonitorError): string {
  return hashSignals([
    ERROR_ID_HASH_SEED,
    category === 'resource-error' ? 'resource-error' : 'js-error',
    error.name,
    normalizeErrorMessage(error.message),
    normalizeStackFrame(error.stack),
  ])
}

/** 抹掉消息里的易变标识与长数字，避免同一错误因参数不同被拆成多条。 */
export function normalizeErrorMessage(message: string): string {
  return message
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[id]')
    .replace(/\b[A-Za-z0-9_-]{24,}\b/g, '[id]')
    .replace(/\b\d{4,}\b/g, '[n]')
    .trim()
    .toLowerCase()
}

/** 取堆栈首帧参与分组：没有 `at` 帧时退回首行，保证分组结果稳定。 */
function normalizeStackFrame(stack: string | undefined): string {
  if (!stack) return ''
  const lines = stack.split('\n')
  const frame =
    lines.find((line) => /\bat\s/.test(line))?.trim() ??
    lines.find((line) => line.trim().length > 0)?.trim() ??
    ''
  return normalizeErrorMessage(frame.slice(0, MAX_STACK_FRAME_LENGTH))
}
