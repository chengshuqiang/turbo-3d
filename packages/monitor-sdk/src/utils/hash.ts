const FNV_OFFSET_BASIS = 0xcbf29ce484222325n
const FNV_PRIME = 0x100000001b3n
const UINT64_MASK = 0xffffffffffffffffn

/** FNV-1a 64 位散列：输入按顺序拼成一个串，输出 16 位十六进制，单向且顺序敏感。 */
export function hashSignals(parts: readonly string[]): string {
  const input = parts.join('|')
  let hash = FNV_OFFSET_BASIS
  for (let index = 0; index < input.length; index += 1) {
    hash ^= BigInt(input.charCodeAt(index))
    hash = (hash * FNV_PRIME) & UINT64_MASK
  }
  return hash.toString(16).padStart(16, '0')
}
