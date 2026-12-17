import { ERROR_ID_HASH_SEED } from '../constants.ts'
import type { MonitorCategory, MonitorError } from '../types/event.ts'
import { hashSignals } from './hash.ts'

/**
 * 错误唯一 ID：分类 + 错误名 + 归一化消息的 16 位散列。
 * 客户端用它做会话级去重，服务端用同一字段聚合相同错误。
 */
export function createErrorId(category: MonitorCategory, error: MonitorError): string {
  return hashSignals([
    ERROR_ID_HASH_SEED,
    category === 'resource-error' ? 'resource-error' : 'js-error',
    error.name,
    normalizeErrorMessage(error.message),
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
