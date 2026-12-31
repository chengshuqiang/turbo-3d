import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import { API_PREFIX } from '@3d-studio/shared'
import type { HealthResponse } from '@3d-studio/shared'
import { createTestContext } from './helpers/create-test-context.ts'
import type { TestContext } from './helpers/create-test-context.ts'

const HEALTH_URL = `${API_PREFIX}/health`

describe('health endpoint', () => {
  let context: TestContext

  beforeEach(() => {
    context = createTestContext()
  })

  afterEach(() => {
    context.cleanup()
  })

  it('返回 ok 且本地 JSON 存储可用', async () => {
    const response = await request(context.app).get(HEALTH_URL).expect(200)
    const body = (response.body as { data: HealthResponse }).data
    expect(body.status).toBe('ok')
    expect(body.storage).toBe('ok')
    expect(typeof body.uptimeSeconds).toBe('number')
    expect(new Date(body.timestamp).toString()).not.toBe('Invalid Date')
  })

  it('响应包含请求 ID 头', async () => {
    const response = await request(context.app).get(HEALTH_URL).expect(200)
    expect(response.headers['x-request-id']).toBeDefined()
  })
})
