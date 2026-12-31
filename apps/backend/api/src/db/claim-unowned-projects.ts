import fs from 'node:fs'
import path from 'node:path'
import { z } from 'zod'
import { readJsonFile, writeJsonFileAtomically } from '@3d-studio/utils/node'
import type { ProjectFile } from '@/modules/projects/models/project-file'
import { projectFileSchema } from '@/modules/projects/models/project-file'

const PROJECT_FILE_EXTENSION = '.json'

/** 认证服务的 users.json：这里只关心归属判定需要的字段。 */
const usersFileSchema = z.object({
  users: z.array(z.object({ id: z.uuid(), createdAt: z.iso.datetime() })),
})

export interface ClaimUnownedProjectsOptions {
  /** 业务 API 的项目目录（AppConfig.projectsDir）。 */
  projectsDir: string
  /** 认证服务的 users.json 路径。 */
  usersFilePath: string
}

export interface ClaimUnownedProjectsResult {
  /** 认领用户 ID；用户文件为空时为 null。 */
  ownerId: string | null
  /** 本次被写入归属的项目数量；重复执行时为 0。 */
  claimed: number
}

/**
 * 一次性迁移：把历史遗留的 `userId === null` 项目归属给最早注册的用户。
 *
 * 认证迁出后业务 API 不再持有用户表，旧实现里的
 * `claimUnownedProjectsForFirstUser` 已删除，这里用脚本承接同一语义。
 * 脚本幂等：已归属的项目会被跳过，可重复执行。
 */
export function claimUnownedProjects({
  projectsDir,
  usersFilePath,
}: ClaimUnownedProjectsOptions): ClaimUnownedProjectsResult {
  const users = usersFileSchema.parse(readJsonFile<unknown>(usersFilePath, '用户 JSON 文件')).users
  const owner = [...users].sort((left, right) => left.createdAt.localeCompare(right.createdAt))[0]
  if (!owner) {
    return { ownerId: null, claimed: 0 }
  }

  let claimed = 0
  for (const fileName of fs.readdirSync(projectsDir)) {
    if (path.extname(fileName).toLowerCase() !== PROJECT_FILE_EXTENSION) {
      continue
    }
    const filePath = path.join(projectsDir, fileName)
    const parsed = projectFileSchema.parse(readJsonFile<unknown>(filePath, '项目文件'))
    if (parsed.userId !== null) {
      continue
    }
    const updated: ProjectFile = { ...parsed, userId: owner.id }
    writeJsonFileAtomically(filePath, updated)
    claimed += 1
  }
  return { ownerId: owner.id, claimed }
}
