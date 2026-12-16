import type { SceneAssetResponse } from '@3d-studio/shared'
import { ApiError } from '@/common/api-error'
import type { ProjectService } from '@/modules/projects/services/project-service'
import type { ProjectAssetRepository } from '@/modules/projects/repositories/project-asset-repository'

export class ProjectAssetService {
  private readonly projects: ProjectService
  private readonly assets: ProjectAssetRepository

  constructor(projects: ProjectService, assets: ProjectAssetRepository) {
    this.projects = projects
    this.assets = assets
  }

  save(projectId: string, userId: string, data: Buffer): SceneAssetResponse {
    this.projects.findById(projectId, userId)
    return this.assets.save(projectId, data)
  }

  find(projectId: string, userId: string, assetId: string) {
    this.projects.findById(projectId, userId)
    const asset = this.assets.find(projectId, assetId)
    if (!asset) {
      throw ApiError.notFound('模型资源不存在或已被删除')
    }
    return asset
  }
}
