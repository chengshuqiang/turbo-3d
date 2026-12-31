/**
 * lint-staged 配置。
 *
 * 第三方 AI 工具 skill 包（`.agents` / `.claude` / `.codebuddy` / `.trae`）按上游原样保留，
 * 不参与 eslint 与 prettier：它们的文档数量很大，一次性传给 prettier 会超出 Windows 命令行上限，
 * 也不应被本项目格式化规则改写。
 */
const THIRD_PARTY_SKILL_SEGMENTS = ['/.agents/', '/.claude/', '/.codebuddy/', '/.trae/']

function isThirdPartySkill(file) {
  const normalized = file.replaceAll('\\', '/')
  return THIRD_PARTY_SKILL_SEGMENTS.some((segment) => normalized.includes(segment))
}

function toCommand(task, files) {
  return `${task} ${files.map((file) => JSON.stringify(file)).join(' ')}`
}

function filterTargets(files) {
  return files.filter((file) => !isThirdPartySkill(file))
}

export default {
  '*.{ts,tsx,vue}': (files) => {
    const targets = filterTargets(files)
    if (targets.length === 0) {
      return []
    }
    return [toCommand('eslint --fix', targets), toCommand('prettier --write', targets)]
  },
  '*.{js,mjs,cjs,json,md,css,yml,yaml}': (files) => {
    const targets = filterTargets(files)
    if (targets.length === 0) {
      return []
    }
    return toCommand('prettier --write', targets)
  },
}
