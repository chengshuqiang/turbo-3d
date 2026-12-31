import type { HighlightToken } from '@/types'

/** 堆栈里的位置片段：`file:line:col`，含可选的协议前缀。 */
const LOCATION_PATTERN = /([^\s()]+:\d+:\d+)/g
/** `at` 关键字：Go/Java/JS 堆栈都以它标记调用帧。 */
const FRAME_KEYWORD = /^(\s*)at(\s+)/

function appendLine(line: string, tokens: HighlightToken[]): void {
  const keyword = FRAME_KEYWORD.exec(line)
  let rest = line
  if (keyword) {
    tokens.push({ text: `${keyword[1] ?? ''}at `, tone: 'keyword' })
    rest = line.slice(keyword[0].length)
  }
  let lastIndex = 0
  LOCATION_PATTERN.lastIndex = 0
  let match = LOCATION_PATTERN.exec(rest)
  while (match !== null) {
    if (match.index > lastIndex) {
      tokens.push({ text: rest.slice(lastIndex, match.index), tone: 'plain' })
    }
    tokens.push({ text: match[0], tone: 'location' })
    lastIndex = match.index + match[0].length
    match = LOCATION_PATTERN.exec(rest)
  }
  if (lastIndex < rest.length) {
    tokens.push({ text: rest.slice(lastIndex), tone: 'plain' })
  }
}

/**
 * 把错误堆栈切成高亮片段：`at` 关键字与 `file:line:column` 位置单独着色，
 * 其余文本原样保留，保证展示与原始堆栈完全一致。
 */
export function highlightStack(stack: string): HighlightToken[] {
  const tokens: HighlightToken[] = []
  const lines = stack.split('\n')
  lines.forEach((line, index) => {
    if (index > 0) tokens.push({ text: '\n', tone: 'plain' })
    appendLine(line, tokens)
  })
  return tokens
}
