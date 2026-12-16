import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { JSON_INDENT_SPACES, PRIVATE_DIRECTORY_MODE, PRIVATE_FILE_MODE } from './constants.js'
import type { TextFileWriteOptions } from './types/index.js'

/**
 * Node 侧文件读写工具。
 * 只通过 `@3d-studio/utils/node` 子路径导出：
 * 浏览器入口（`@3d-studio/utils`）不会打包任何 node:fs 代码。
 */

/** 目录不存在时递归创建，并收紧为仅当前用户可访问。 */
export function ensureDirectory(directory: string): void {
  fs.mkdirSync(directory, { recursive: true, mode: PRIVATE_DIRECTORY_MODE })
}

/** 读取 UTF-8 文本文件。 */
export function readTextFile(filePath: string): string {
  return fs.readFileSync(filePath, 'utf8')
}

/** 写入 UTF-8 文本文件；默认覆盖写，可用 `flag: 'wx'` 要求文件不存在。 */
export function writeTextFile(
  filePath: string,
  content: string,
  options: TextFileWriteOptions = {},
): void {
  ensureDirectory(path.dirname(filePath))
  fs.writeFileSync(filePath, content, {
    encoding: 'utf8',
    mode: PRIVATE_FILE_MODE,
    ...options,
  })
}

/** 读取并解析 JSON；失败时抛出带文件名的错误，便于定位损坏文件。 */
export function readJsonFile<T>(filePath: string, label = 'JSON 文件'): T {
  try {
    return JSON.parse(readTextFile(filePath)) as T
  } catch (error) {
    throw new Error(`${label} ${path.basename(filePath)} 无法读取或解析`, { cause: error })
  }
}

/** 文件存在才解析 JSON，不存在返回 null。 */
export function readJsonFileIfExists<T>(filePath: string, label?: string): T | null {
  return fs.existsSync(filePath) ? readJsonFile<T>(filePath, label) : null
}

/** 原子写入 JSON：先写临时文件再 rename，进程崩溃也不会截断用户数据。 */
export function writeJsonFileAtomically(filePath: string, value: unknown): void {
  const directory = path.dirname(filePath)
  ensureDirectory(directory)
  const temporaryPath = path.join(
    directory,
    `${path.basename(filePath)}.${process.pid}.${randomUUID()}.tmp`,
  )

  try {
    fs.writeFileSync(temporaryPath, `${JSON.stringify(value, null, JSON_INDENT_SPACES)}\n`, {
      encoding: 'utf8',
      flag: 'wx',
      mode: PRIVATE_FILE_MODE,
    })
    fs.renameSync(temporaryPath, filePath)
  } catch (error) {
    if (fs.existsSync(temporaryPath)) {
      fs.unlinkSync(temporaryPath)
    }
    throw error
  }
}
