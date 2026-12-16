import { randomUUID } from 'node:crypto'
import path from 'node:path'
import type { GenerationTaskResponse } from '@3d-studio/shared'
import { readJsonFileIfExists, writeTextFile } from '@3d-studio/utils/node'
import { JSON_INDENT_SPACES } from '@3d-studio/utils'
import { z } from 'zod'
import { ApiError } from '../../../common/api-error.js'

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const generationTaskSchema = z.strictObject({
  id: z.uuid(),
  status: z.literal('failed'),
  message: z.string(),
  createdAt: z.iso.datetime(),
  sourceAssetIds: z.array(z.uuid()).length(3),
})

export class GenerationTaskRepository {
  private readonly assetsDir: string

  constructor(assetsDir: string) {
    this.assetsDir = assetsDir
  }

  create(
    projectId: string,
    message: string,
    sourceAssetIds: readonly string[],
  ): GenerationTaskResponse {
    const task: GenerationTaskResponse = {
      id: randomUUID(),
      status: 'failed',
      message,
      createdAt: new Date().toISOString(),
      sourceAssetIds: [...sourceAssetIds],
    }
    const directory = this.projectDirectory(projectId)
    writeTextFile(
      path.join(directory, `${task.id}.json`),
      `${JSON.stringify(task, null, JSON_INDENT_SPACES)}\n`,
      { flag: 'wx' },
    )
    return task
  }

  find(projectId: string, taskId: string): GenerationTaskResponse | null {
    if (!UUID_PATTERN.test(taskId)) {
      return null
    }
    const filePath = path.join(this.projectDirectory(projectId), `${taskId}.json`)
    const value = readJsonFileIfExists<unknown>(filePath, '生成任务文件')
    if (value === null) {
      return null
    }
    const task = generationTaskSchema.parse(value)
    if (task.id !== taskId) {
      throw new Error('生成任务文件 ID 与文件名不匹配')
    }
    return task
  }

  private projectDirectory(projectId: string): string {
    if (!UUID_PATTERN.test(projectId)) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return path.join(this.assetsDir, projectId, 'generation-tasks')
  }
}
