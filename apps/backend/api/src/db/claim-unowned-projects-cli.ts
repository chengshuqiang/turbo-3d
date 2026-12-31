import path from 'node:path'
import process from 'node:process'
import { claimUnownedProjects } from '@/db/claim-unowned-projects'
import { loadConfig, loadEnvFiles } from '@/config/app-config'

/**
 * 命令行入口：把无主项目归属给最早注册的用户。
 *
 * 用法（在仓库根目录）：
 *   pnpm --filter @3d-studio/api migrate:claim-projects <users.json 路径>
 * 默认读取 apps/backend/auth/data/users.json 的副本或原文件均可，脚本只读该文件。
 */
loadEnvFiles()

const usersFilePath = process.argv[2]
if (!usersFilePath) {
  process.stderr.write(
    '用法：pnpm --filter @3d-studio/api migrate:claim-projects <users.json 路径>\n',
  )
  process.exit(1)
}

const config = loadConfig()
const result = claimUnownedProjects({
  projectsDir: config.projectsDir,
  usersFilePath: path.resolve(usersFilePath),
})

if (result.ownerId === null) {
  process.stdout.write('用户文件为空，没有可认领的归属用户\n')
} else {
  process.stdout.write(`已把 ${result.claimed} 个项目归属给用户 ${result.ownerId}\n`)
}
