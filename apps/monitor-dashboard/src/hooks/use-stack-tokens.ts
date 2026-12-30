import { useMemo } from 'react'
import type { HighlightToken } from '@/types'
import { highlightStack } from '@/utils/highlight'

/** 堆栈高亮片段：空堆栈返回空数组，由组件展示占位文案。 */
export function useStackTokens(stack?: string): HighlightToken[] {
  return useMemo(() => (stack ? highlightStack(stack) : []), [stack])
}
