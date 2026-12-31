import { existsSync, lstatSync, readdirSync, rmSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/**
 * 清理脚本：删除构建产物、缓存、日志，可选删除 node_modules。
 *
 * 用法：
 *   node scripts/clean.mjs              # dist / .turbo / coverage / logs / *.log / *.tsbuildinfo
 *   node scripts/clean.mjs --dry-run    # 只打印将被删除的内容与体积
 *   node scripts/clean.mjs --all        # 额外删除 node_modules 与 .pnpm-store
 */

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const ARGUMENTS = new Set(process.argv.slice(2))
const DRY_RUN = ARGUMENTS.has('--dry-run')
const WITH_NODE_MODULES = ARGUMENTS.has('--all') || ARGUMENTS.has('--node-modules')

/** 根目录与各 workspace 共有的构建 / 缓存 / 日志产物。 */
const ARTIFACT_TARGETS = [
  'dist',
  'dist-ssr',
  '.turbo',
  'coverage',
  '.vitest',
  'playwright-report',
  'test-results',
  'logs',
  '.logs',
]
/** 只在需要时可删除的依赖目录。 */
const DEPENDENCY_TARGETS = ['node_modules', '.pnpm-store']
/** 不允许被清理逻辑命中的目录名，防止路径写错误删源码与用户数据。 */
const PROTECTED_NAMES = new Set(['src', 'data', '.git', 'apps', 'packages'])
const PROTECTED_FILES = new Set(['.env', '.env.local'])

function listChildDirectories(parent) {
  if (!existsSync(parent)) return []
  return readdirSync(parent, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && !entry.name.startsWith('.'))
    .map((entry) => join(parent, entry.name))
}

/** 收集所有 workspace 目录：apps/backend/*、apps/frontend/*、packages/*，以及根目录。 */
function collectWorkspaceDirectories() {
  const appGroups = listChildDirectories(join(REPO_ROOT, 'apps')).flatMap(listChildDirectories)
  return [
    REPO_ROOT,
    ...appGroups,
    ...listChildDirectories(join(REPO_ROOT, 'packages')),
  ]
}

function isInsideRepo(path) {
  const rel = relative(REPO_ROOT, path)
  return rel !== '' && !rel.startsWith('..') && !rel.includes(`..${sep}`)
}

function isProtected(path) {
  const name = path.split(sep).at(-1) ?? ''
  return PROTECTED_NAMES.has(name) || PROTECTED_FILES.has(name)
}

function directorySize(path) {
  let total = 0
  const stack = [path]
  while (stack.length > 0) {
    const current = stack.pop()
    let stats
    try {
      stats = lstatSync(current)
    } catch {
      continue
    }
    if (stats.isSymbolicLink()) continue
    if (stats.isDirectory()) {
      try {
        for (const entry of readdirSync(current)) stack.push(join(current, entry))
      } catch {
        // 无权限的目录跳过，体积统计不因此中断。
      }
      continue
    }
    total += stats.size
  }
  return total
}

function formatSize(bytes) {
  if (bytes < 1024) return `${bytes} B`
  const units = ['KB', 'MB', 'GB', 'TB']
  let value = bytes / 1024
  let unitIndex = 0
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  return `${value.toFixed(1)} ${units[unitIndex]}`
}

/** 收集根目录与 workspace 顶层散落的日志 / tsbuildinfo 文件。 */
function collectLooseFiles(directories) {
  const files = []
  for (const directory of directories) {
    if (!existsSync(directory)) continue
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      if (!entry.isFile()) continue
      const name = entry.name
      if (name.endsWith('.log') || name.endsWith('.tsbuildinfo')) {
        files.push(join(directory, name))
      }
    }
  }
  return files
}

function collectTargets() {
  const directories = collectWorkspaceDirectories()
  const names = WITH_NODE_MODULES ? [...ARTIFACT_TARGETS, ...DEPENDENCY_TARGETS] : ARTIFACT_TARGETS
  const targets = []
  for (const directory of directories) {
    for (const name of names) {
      const path = join(directory, name)
      if (!existsSync(path)) continue
      if (!isInsideRepo(path) || isProtected(path)) continue
      targets.push(path)
    }
  }
  for (const file of collectLooseFiles(directories)) {
    if (isInsideRepo(file) && !PROTECTED_FILES.has(file.split(sep).at(-1) ?? '')) {
      targets.push(file)
    }
  }
  return [...new Set(targets)]
}

function remove(target) {
  const stats = lstatSync(target)
  const bytes = stats.isDirectory() ? directorySize(target) : stats.size
  if (DRY_RUN) {
    console.log(`  [dry-run] ${relative(REPO_ROOT, target)} (${formatSize(bytes)})`)
    return { bytes }
  }
  try {
    rmSync(target, { recursive: true, force: true, maxRetries: 3, retryDelay: 200 })
  } catch (error) {
    console.error(`  删除失败：${relative(REPO_ROOT, target)} -> ${error.message}`)
    return { bytes, failed: true }
  }
  console.log(`  deleted ${relative(REPO_ROOT, target)} (${formatSize(bytes)})`)
  return { bytes }
}

const targets = collectTargets()

console.log(
  DRY_RUN
    ? `将清理 ${targets.length} 项${WITH_NODE_MODULES ? '' : '（未包含 node_modules）'}`
    : `开始清理 ${targets.length} 项…`,
)

let failedCount = 0
let freedBytes = 0
for (const target of targets) {
  const result = remove(target)
  freedBytes += result.bytes
  if (result.failed) failedCount += 1
}

if (DRY_RUN) {
  console.log(`dry-run 结束：共 ${formatSize(freedBytes)}，未删除任何文件。`)
} else {
  console.log(`清理完成：释放约 ${formatSize(freedBytes)}。`)
  if (!WITH_NODE_MODULES) {
    console.log('如需连同 node_modules / .pnpm-store 一起删除，请运行 pnpm clean:all。')
  }
  if (failedCount > 0) {
    console.error(`有 ${failedCount} 项删除失败，请关闭占用进程（如 dev server）后重试。`)
    process.exitCode = 1
  }
}
