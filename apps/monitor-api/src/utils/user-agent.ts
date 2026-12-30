/** UA 到浏览器名称的归类规则，顺序即优先级（先匹配更具体的内核标识）。 */
const BROWSER_RULES: readonly { name: string; pattern: RegExp }[] = [
  { name: 'Edge', pattern: /Edg[A-Z]?\// },
  { name: 'Opera', pattern: /OPR\// },
  { name: 'Firefox', pattern: /Firefox\// },
  { name: 'Chrome', pattern: /Chrome\// },
  { name: 'Safari', pattern: /Safari\// },
]

/** 从脱敏 UA 中提取浏览器名称；识别不出时返回 undefined，不猜默认值。 */
export function resolveBrowserName(userAgent: string | undefined): string | undefined {
  if (!userAgent) return undefined
  return BROWSER_RULES.find((rule) => rule.pattern.test(userAgent))?.name
}
