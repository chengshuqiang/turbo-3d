import express from 'express'
import { Router } from 'express'
import type { ProjectAssetController } from '../controllers/project-asset-controller.js'
import { MAX_SCENE_ASSET_BYTES } from '@3d-studio/shared'

interface ProjectAssetRouterDeps {
  controller: ProjectAssetController
}

export function createProjectAssetRouter({ controller }: ProjectAssetRouterDeps): Router {
  const router = Router({ mergeParams: true })
  router.post(
    '/',
    express.raw({
      type: ['model/gltf-binary', 'image/png', 'image/jpeg', 'application/octet-stream'],
      limit: `${MAX_SCENE_ASSET_BYTES}b`,
    }),
    controller.upload,
  )
  router.get('/:assetId', controller.download)
  return router
}
