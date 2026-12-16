/**
 * 清洗用户可见名称：去掉控制字符，按长度上限截断，空串回落到兜底文案。
 * 长度按 UTF-16 码元计算，与后端 `max()` 校验保持一致。
 */
export function sanitizeName(raw: string, maxLength: number, fallback: string): string {
  let name = ''
  for (const character of raw) {
    const codePoint = character.codePointAt(0) ?? 0
    if (codePoint < 32 || codePoint === 127 || name.length + character.length > maxLength) {
      continue
    }
    name += character
  }
  return name.trim() || fallback
}
