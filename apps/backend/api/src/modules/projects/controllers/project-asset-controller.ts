import type { Request, RequestHandler } from 'express'
import { ApiError } from '@/common/api-error'
import { successBody } from '@/common/api-response'
import type { ProjectAssetService } from '@/modules/projects/services/project-asset-service'

function getParam(req: Request, key: string): string {
  const value = req.params[key]
  if (typeof value !== 'string') {
    throw ApiError.notFound()
  }
  return value
}

function getUserId(req: Request): string {
  if (typeof req.authenticatedUserId !== 'string') {
    throw ApiError.unauthorized()
  }
  return req.authenticatedUserId
}

export class ProjectAssetController {
  private readonly service: ProjectAssetService

  constructor(service: ProjectAssetService) {
    this.service = service
  }

  readonly upload: RequestHandler = (req, res) => {
    if (!Buffer.isBuffer(req.body)) {
      throw ApiError.validation('文件内容为空或 Content-Type 不受支持')
    }
    const asset = this.service.save(getParam(req, 'id'), getUserId(req), req.body)
    res.status(201).json(successBody(asset))
  }

  readonly download: RequestHandler = (req, res) => {
    const asset = this.service.find(getParam(req, 'id'), getUserId(req), getParam(req, 'assetId'))
    const mimeType =
      asset.format === 'glb'
        ? 'model/gltf-binary'
        : asset.format === 'png'
          ? 'image/png'
          : 'image/jpeg'
    res.type(mimeType).set('Cache-Control', 'private, no-store').send(asset.data)
  }
}
