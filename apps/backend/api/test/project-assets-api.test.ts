import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { deflateSync } from 'node:zlib'
import {
  API_PREFIX,
  AUTH_ACCESS_TOKEN_HEADER_NAME,
  MAX_IMPORTED_NODE_COUNT,
} from '@3d-studio/shared'
import type { Project } from '@3d-studio/shared'
import { createTestContext } from './helpers/create-test-context.ts'
import type { TestContext } from './helpers/create-test-context.ts'

const PROJECTS_URL = `${API_PREFIX}/projects`

/** 从统一响应外壳中取出业务数据。 */
function dataOf<T>(response: { body: unknown }): T {
  return (response.body as { data: T }).data
}

function createValidGlb(nodeCount = 0): Buffer {
  const json = Buffer.from(
    JSON.stringify({
      asset: { version: '2.0' },
      scene: 0,
      scenes: [{ nodes: [] }],
      nodes: Array.from({ length: nodeCount }, () => ({})),
    }),
  )
  const padding = (4 - (json.length % 4)) % 4
  const jsonChunk = Buffer.concat([json, Buffer.alloc(padding, 0x20)])
  const data = Buffer.alloc(20 + jsonChunk.length)
  data.write('glTF', 0)
  data.writeUInt32LE(2, 4)
  data.writeUInt32LE(data.length, 8)
  data.writeUInt32LE(jsonChunk.length, 12)
  data.writeUInt32LE(0x4e4f534a, 16)
  jsonChunk.copy(data, 20)
  return data
}

function crc32(data: Buffer): number {
  let crc = 0xffffffff
  for (const byte of data) {
    crc ^= byte
    for (let bit = 0; bit < 8; bit += 1) {
      crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1
    }
  }
  return (crc ^ 0xffffffff) >>> 0
}

function createValidPng(width = 1, height = 1): Buffer {
  const chunk = (type: string, value: Buffer): Buffer => {
    const typeBuffer = Buffer.from(type, 'ascii')
    const header = Buffer.alloc(4)
    header.writeUInt32BE(value.length)
    const checksum = Buffer.alloc(4)
    checksum.writeUInt32BE(crc32(Buffer.concat([typeBuffer, value])))
    return Buffer.concat([header, typeBuffer, value, checksum])
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  header[8] = 8
  header[9] = 6
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.from([0, 0xff, 0xff, 0xff, 0xff]))),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

describe('project file assets API', () => {
  let context: TestContext
  let owner: Awaited<ReturnType<TestContext['signIn']>>

  beforeEach(async () => {
    context = createTestContext()
    owner = await context.signIn()
  })

  afterEach(() => context.cleanup())

  it('validates, stores, and serves an owned GLB resource', async () => {
    const created = await owner.agent
      .post(PROJECTS_URL)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({ name: '模型项目' })
      .expect(201)
    const project = dataOf<Project>(created)
    const glb = createValidGlb()

    const upload = await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .set('Content-Type', 'model/gltf-binary')
      .send(glb)
      .expect(201)
    const asset = dataOf<{ id: string; format: string; size: number }>(upload)
    expect(asset.format).toBe('glb')
    expect(asset.size).toBe(glb.length)

    await owner.agent.get(`${PROJECTS_URL}/${project.id}/assets/${asset.id}`).expect(200)
    const imported = {
      id: crypto.randomUUID(),
      name: '导入的模型',
      type: 'importedMesh',
      assetId: asset.id,
      visible: true,
      color: '#009b62',
      transform: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0 },
        scale: { x: 1, y: 1, z: 1 },
      },
    }
    await owner.agent
      .put(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({ objects: [imported] })
      .expect(200)

    const other = await context.signIn('other@example.test')
    await other.agent.get(`${PROJECTS_URL}/${project.id}/assets/${asset.id}`).expect(404)
    await other.agent
      .put(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, other.token)
      .send({ objects: [{ ...imported, assetId: crypto.randomUUID() }] })
      .expect(404)
  })

  it('copies imported model assets into an independent project directory', async () => {
    const created = await owner.agent
      .post(PROJECTS_URL)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({ name: '带模型的项目' })
      .expect(201)
    const project = dataOf<Project>(created)
    const upload = await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .set('Content-Type', 'model/gltf-binary')
      .send(createValidGlb())
      .expect(201)
    const asset = dataOf<{ id: string }>(upload)
    await owner.agent
      .put(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({
        objects: [
          {
            id: crypto.randomUUID(),
            name: '导入的模型',
            type: 'importedMesh',
            assetId: asset.id,
            visible: true,
            color: '#009b62',
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0 },
              scale: { x: 1, y: 1, z: 1 },
            },
          },
        ],
      })
      .expect(200)

    const copied = await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/duplicate`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .expect(201)
    const copy = dataOf<Project>(copied)

    await owner.agent.get(`${PROJECTS_URL}/${copy.id}/assets/${asset.id}`).expect(200)

    // 副本拥有独立资源目录，删除原项目不能破坏副本中的模型。
    await owner.agent
      .delete(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .expect(200)
    await owner.agent.get(`${PROJECTS_URL}/${copy.id}/assets/${asset.id}`).expect(200)
  })

  it('rejects invalid model bytes and invalid imported-object references', async () => {
    const created = await owner.agent
      .post(PROJECTS_URL)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({ name: '损坏文件测试' })
      .expect(201)
    const project = dataOf<Project>(created)
    await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .set('Content-Type', 'model/gltf-binary')
      .send(Buffer.from('not a glb'))
      .expect(400)
    await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .set('Content-Type', 'model/gltf-binary')
      .send(createValidGlb(MAX_IMPORTED_NODE_COUNT + 1))
      .expect(400)
    await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .set('Content-Type', 'image/png')
      .send(createValidPng(4097, 1))
      .expect(400)

    await owner.agent
      .put(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({
        objects: [
          {
            id: crypto.randomUUID(),
            name: '无资源模型',
            type: 'importedMesh',
            visible: true,
            color: '#009b62',
            transform: {
              position: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0 },
              scale: { x: 1, y: 1, z: 1 },
            },
          },
        ],
      })
      .expect(400)
  })

  it('cleans project resources when the owning project is deleted', async () => {
    const created = await owner.agent
      .post(PROJECTS_URL)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({ name: '资源清理测试' })
      .expect(201)
    const project = dataOf<Project>(created)
    await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .set('Content-Type', 'model/gltf-binary')
      .send(createValidGlb())
      .expect(201)

    const projectAssets = path.join(context.dataDir, 'assets', project.id)
    expect(fs.existsSync(projectAssets)).toBe(true)
    await owner.agent
      .delete(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .expect(200)
    expect(fs.existsSync(projectAssets)).toBe(false)
  })

  it('records a retrievable failed task when no real AI provider is configured', async () => {
    const created = await owner.agent
      .post(PROJECTS_URL)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({ name: '生成任务测试' })
      .expect(201)
    const project = dataOf<Project>(created)
    const image = await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .set('Content-Type', 'image/png')
      .send(createValidPng())
      .expect(201)
    const assetId = dataOf<{ id: string }>(image).id
    const response = await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/generations`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({
        frontAssetId: assetId,
        sideAssetId: assetId,
        topAssetId: assetId,
      })
      .expect(201)
    expect(dataOf<{ status: string }>(response).status).toBe('failed')
    expect(dataOf<{ message: string }>(response).message).toContain('尚未配置真实')
    expect(dataOf<{ sourceAssetIds: string[] }>(response).sourceAssetIds).toEqual([
      assetId,
      assetId,
      assetId,
    ])
    const taskId = dataOf<{ id: string }>(response).id
    const task = await owner.agent
      .get(`${PROJECTS_URL}/${project.id}/generations/${taskId}`)
      .expect(200)
    expect(dataOf<{ status: string }>(task).status).toBe('failed')
  })

  it('serves public project assets to other users but keeps uploads owner-only', async () => {
    const created = await owner.agent
      .post(PROJECTS_URL)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({ name: '公开模型' })
      .expect(201)
    const project = dataOf<Project>(created)
    const upload = await owner.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .set('Content-Type', 'model/gltf-binary')
      .send(createValidGlb())
      .expect(201)
    const asset = dataOf<{ id: string }>(upload)

    const viewer = await context.signIn('asset-viewer@example.test')
    await viewer.agent.get(`${PROJECTS_URL}/${project.id}/assets/${asset.id}`).expect(404)

    await owner.agent
      .put(`${PROJECTS_URL}/${project.id}`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, owner.token)
      .send({ visibility: 'public' })
      .expect(200)

    await viewer.agent.get(`${PROJECTS_URL}/${project.id}/assets/${asset.id}`).expect(200)
    await viewer.agent
      .post(`${PROJECTS_URL}/${project.id}/assets`)
      .set(AUTH_ACCESS_TOKEN_HEADER_NAME, viewer.token)
      .set('Content-Type', 'model/gltf-binary')
      .send(createValidGlb())
      .expect(404)
  })
})
