import type { CreateGenerationTaskInput, GenerationTaskResponse } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'
import type { ProjectAssetRepository } from '@/modules/projects/repositories/project-asset-repository'
import type { GenerationTaskRepository } from '@/modules/projects/repositories/generation-task-repository'
import type { ProjectService } from '@/modules/projects/services/project-service'
import type { ThreeViewGenerationProvider } from '@/modules/projects/types'

class UnconfiguredGenerationProvider implements ThreeViewGenerationProvider {
  isConfigured(): boolean {
    return false
  }
}

export class GenerationTaskService {
  private readonly projects: ProjectService
  private readonly assets: ProjectAssetRepository
  private readonly tasks: GenerationTaskRepository
  private readonly provider: ThreeViewGenerationProvider

  constructor(
    projects: ProjectService,
    assets: ProjectAssetRepository,
    tasks: GenerationTaskRepository,
    provider: ThreeViewGenerationProvider = new UnconfiguredGenerationProvider(),
  ) {
    this.projects = projects
    this.assets = assets
    this.tasks = tasks
    this.provider = provider
  }

  create(
    projectId: string,
    userId: string,
    input: CreateGenerationTaskInput,
  ): GenerationTaskResponse {
    this.projects.findById(projectId, userId)
    for (const assetId of [input.frontAssetId, input.sideAssetId, input.topAssetId]) {
      const asset = this.assets.find(projectId, assetId)
      if (!asset || (asset.format !== 'png' && asset.format !== 'jpeg')) {
        throw ApiError.validation('三视图必须引用当前项目内有效的 PNG/JPEG 图片')
      }
    }
    const message = this.provider.isConfigured()
      ? '当前构建未注册可执行的三维生成 Provider'
      : '尚未配置真实 3D 生成服务；图片已校验保存，未生成模型'
    return this.tasks.create(projectId, message, [
      input.frontAssetId,
      input.sideAssetId,
      input.topAssetId,
    ])
  }

  find(projectId: string, userId: string, taskId: string): GenerationTaskResponse {
    this.projects.findById(projectId, userId)
    const task = this.tasks.find(projectId, taskId)
    if (!task) {
      throw ApiError.notFound('生成任务不存在')
    }
    return task
  }
}
