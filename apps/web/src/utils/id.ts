/** 生成场景对象 ID。优先使用浏览器原生 crypto，缺失时退化为时间戳 + 随机串。 */
export function createSceneObjectId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `obj-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
