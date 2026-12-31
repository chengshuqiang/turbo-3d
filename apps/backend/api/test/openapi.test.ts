import { afterEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { API_PREFIX } from '@3d-studio/shared'
import { createTestContext } from './helpers/create-test-context.ts'

describe('business OpenAPI document', () => {
  const contexts: ReturnType<typeof createTestContext>[] = []

  afterEach(() => {
    for (const context of contexts.splice(0)) {
      context.cleanup()
    }
  })

  it('serves actual routes and schemas derived from request DTOs', async () => {
    const context = createTestContext()
    contexts.push(context)

    const response = await request(context.app).get(`${API_PREFIX}/openapi.json`).expect(200)
    const document = response.body as {
      openapi: string
      paths: Record<string, unknown>
      components: {
        schemas: Record<string, { required?: string[] }>
        securitySchemes: Record<string, { type?: string; scheme?: string }>
      }
    }

    expect(document.openapi).toBe('3.1.0')
    expect(document.paths).not.toHaveProperty('/auth/login')
    expect(document.paths).toHaveProperty('/projects/{id}/assets/{assetId}')
    expect(document.paths).toHaveProperty('/projects/{id}/duplicate')
    expect(document.paths).toHaveProperty('/projects/{id}/generations/{taskId}')
    expect(document.components.securitySchemes.bearerAuth).toMatchObject({
      type: 'http',
      scheme: 'bearer',
    })
    expect(document.components.schemas.CreateGenerationTaskInput?.required).toEqual([
      'frontAssetId',
      'sideAssetId',
      'topAssetId',
    ])
  })
})
