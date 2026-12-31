import { timingSafeEqual } from 'node:crypto'

/** 常量时间字符串比较，长度不一致时也执行一次比较避免时序泄漏。 */
export function constantTimeEqual(actual: string | undefined, expected: string): boolean {
  if (!actual) return false
  const actualBytes = Buffer.from(actual)
  const expectedBytes = Buffer.from(expected)
  if (actualBytes.length !== expectedBytes.length) {
    const padded = Buffer.alloc(expectedBytes.length)
    actualBytes.copy(padded, 0, 0, expectedBytes.length)
    timingSafeEqual(padded, expectedBytes)
    return false
  }
  return timingSafeEqual(actualBytes, expectedBytes)
}
