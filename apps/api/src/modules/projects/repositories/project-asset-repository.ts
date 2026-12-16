import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import {
  MAX_IMPORTED_ACCESSOR_ELEMENTS,
  MAX_IMPORTED_MESH_COUNT,
  MAX_IMPORTED_NODE_COUNT,
  MAX_PROJECT_ASSET_COUNT,
  MAX_REFERENCE_IMAGE_DIMENSION,
  MAX_REFERENCE_IMAGE_BYTES,
  MAX_SCENE_ASSET_BYTES,
} from '@3d-studio/shared'
import type { SceneAssetFormat, SceneAssetResponse } from '@3d-studio/shared'
import { z } from 'zod'
import { ApiError } from '../../../common/api-error.ts'

const ASSET_ID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
const GLB_MAGIC = Buffer.from('glTF')
const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
const glbJsonSchema = z
  .object({
    asset: z.object({ version: z.literal('2.0') }).passthrough(),
    meshes: z.array(z.unknown()).max(MAX_IMPORTED_MESH_COUNT).optional(),
    nodes: z.array(z.unknown()).max(MAX_IMPORTED_NODE_COUNT).optional(),
    accessors: z
      .array(z.object({ count: z.number().int().nonnegative() }).passthrough())
      .max(MAX_IMPORTED_NODE_COUNT * 4)
      .optional(),
  })
  .passthrough()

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

function isValidPng(data: Buffer): boolean {
  let offset = PNG_MAGIC.length
  let hasHeader = false
  let hasImageData = false
  while (offset + 12 <= data.length) {
    const length = data.readUInt32BE(offset)
    if (length > data.length - offset - 12) {
      return false
    }
    const type = data.toString('ascii', offset + 4, offset + 8)
    const chunkData = data.subarray(offset + 8, offset + 8 + length)
    const expectedCrc = data.readUInt32BE(offset + 8 + length)
    if (crc32(data.subarray(offset + 4, offset + 8 + length)) !== expectedCrc) {
      return false
    }
    if (type === 'IHDR') {
      if (hasHeader || offset !== PNG_MAGIC.length || length !== 13) {
        return false
      }
      const width = chunkData.readUInt32BE(0)
      const height = chunkData.readUInt32BE(4)
      hasHeader =
        width > 0 &&
        height > 0 &&
        width <= MAX_REFERENCE_IMAGE_DIMENSION &&
        height <= MAX_REFERENCE_IMAGE_DIMENSION
    } else if (type === 'IDAT') {
      hasImageData = true
    } else if (type === 'IEND') {
      return length === 0 && hasHeader && hasImageData && offset + 12 === data.length
    }
    offset += length + 12
  }
  return false
}

function identifyAsset(data: Buffer): SceneAssetFormat {
  if (data.length >= 20 && data.subarray(0, 4).equals(GLB_MAGIC)) {
    const version = data.readUInt32LE(4)
    const declaredLength = data.readUInt32LE(8)
    const jsonChunkLength = data.readUInt32LE(12)
    const jsonChunkType = data.readUInt32LE(16)
    if (
      version === 2 &&
      declaredLength === data.length &&
      jsonChunkType === 0x4e4f534a &&
      jsonChunkLength >= 2 &&
      20 + jsonChunkLength <= data.length
    ) {
      try {
        const document: unknown = JSON.parse(data.toString('utf8', 20, 20 + jsonChunkLength).trim())
        const parsedDocument = glbJsonSchema.safeParse(document)
        const accessorElementCount = parsedDocument.success
          ? (parsedDocument.data.accessors ?? []).reduce(
              (total, accessor) => total + accessor.count,
              0,
            )
          : MAX_IMPORTED_ACCESSOR_ELEMENTS + 1
        if (
          !parsedDocument.success ||
          accessorElementCount > MAX_IMPORTED_ACCESSOR_ELEMENTS ||
          jsonChunkLength % 4 !== 0
        ) {
          throw ApiError.validation('GLB 场景结构无效或超过网格/节点/顶点解析限制')
        }
        let offset = 20 + jsonChunkLength
        let hasBinaryChunk = false
        while (offset < data.length) {
          if (offset + 8 > data.length) {
            throw ApiError.validation('GLB 文件块长度无效')
          }
          const chunkLength = data.readUInt32LE(offset)
          const chunkType = data.readUInt32LE(offset + 4)
          if (
            chunkLength % 4 !== 0 ||
            offset + 8 + chunkLength > data.length ||
            (chunkType !== 0x004e4942 && chunkType !== 0x4e4f534a) ||
            chunkType === 0x4e4f534a ||
            hasBinaryChunk
          ) {
            throw ApiError.validation('GLB 文件包含不支持或不完整的数据块')
          }
          hasBinaryChunk = true
          offset += 8 + chunkLength
        }
        return 'glb'
      } catch (error) {
        if (error instanceof ApiError) {
          throw error
        }
        throw ApiError.validation('GLB 文件中的场景 JSON 无法解析')
      }
    }
    throw ApiError.validation('GLB 文件头或长度无效，仅支持有效的 glTF 2.0 二进制文件')
  }
  if (data.length >= PNG_MAGIC.length && data.subarray(0, PNG_MAGIC.length).equals(PNG_MAGIC)) {
    if (isValidPng(data)) {
      return 'png'
    }
    throw ApiError.validation('PNG 文件结构无效或校验失败')
  }
  if (
    data.length >= 12 &&
    data[0] === 0xff &&
    data[1] === 0xd8 &&
    data.at(-2) === 0xff &&
    data.at(-1) === 0xd9
  ) {
    let offset = 2
    let hasFrame = false
    let hasImageData = false
    while (offset + 4 < data.length - 2) {
      if (data[offset] !== 0xff) {
        break
      }
      const marker = data[offset + 1]
      if (marker === 0xda) {
        const scanLength = data.readUInt16BE(offset + 2)
        hasImageData = scanLength >= 6 && offset + 2 + scanLength < data.length - 2
        break
      }
      const segmentLength = data.readUInt16BE(offset + 2)
      if (segmentLength < 2 || offset + 2 + segmentLength > data.length) {
        break
      }
      if (
        marker >= 0xc0 &&
        marker <= 0xc3 &&
        segmentLength >= 7 &&
        data.readUInt16BE(offset + 5) > 0 &&
        data.readUInt16BE(offset + 7) > 0 &&
        data.readUInt16BE(offset + 5) <= MAX_REFERENCE_IMAGE_DIMENSION &&
        data.readUInt16BE(offset + 7) <= MAX_REFERENCE_IMAGE_DIMENSION
      ) {
        hasFrame = true
      }
      offset += 2 + segmentLength
    }
    if (hasFrame && hasImageData) {
      return 'jpeg'
    }
    throw ApiError.validation('JPEG 文件结构无效或缺少图像帧数据')
  }
  throw ApiError.validation('文件内容不匹配支持的 GLB、PNG 或 JPEG 格式')
}

export class ProjectAssetRepository {
  private readonly assetsDir: string

  constructor(assetsDir: string) {
    this.assetsDir = assetsDir
  }

  save(projectId: string, data: Buffer): SceneAssetResponse {
    const format = identifyAsset(data)
    const limit = format === 'glb' ? MAX_SCENE_ASSET_BYTES : MAX_REFERENCE_IMAGE_BYTES
    if (data.length === 0 || data.length > limit) {
      throw ApiError.validation(
        `文件大小必须在 1 字节至 ${Math.floor(limit / 1024 / 1024)} MB 之间`,
      )
    }

    const id = randomUUID()
    const directory = this.projectDirectory(projectId)
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 })
    const assetCount = fs
      .readdirSync(directory, { withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(glb|png|jpeg)$/i.test(entry.name)).length
    if (assetCount >= MAX_PROJECT_ASSET_COUNT) {
      throw ApiError.validation(`单个项目最多保存 ${MAX_PROJECT_ASSET_COUNT} 个文件资源`)
    }
    fs.writeFileSync(path.join(directory, `${id}.${format}`), data, { flag: 'wx', mode: 0o600 })
    return { id, format, size: data.length }
  }

  find(projectId: string, id: string): { data: Buffer; format: SceneAssetFormat } | null {
    if (!ASSET_ID_PATTERN.test(id)) {
      return null
    }
    const directory = this.projectDirectory(projectId)
    for (const format of ['glb', 'png', 'jpeg'] as const) {
      const filePath = path.join(directory, `${id}.${format}`)
      if (fs.existsSync(filePath)) {
        return { data: fs.readFileSync(filePath), format }
      }
    }
    return null
  }

  /** 复制项目资源目录，使导入模型在副本中保持可读取。 */
  duplicateProject(sourceProjectId: string, targetProjectId: string): void {
    const sourceDirectory = this.projectDirectory(sourceProjectId)
    if (!fs.existsSync(sourceDirectory)) {
      return
    }
    const targetDirectory = this.projectDirectory(targetProjectId)
    fs.mkdirSync(targetDirectory, { recursive: true, mode: 0o700 })
    for (const entry of fs.readdirSync(sourceDirectory, { withFileTypes: true })) {
      if (!entry.isFile()) {
        continue
      }
      fs.copyFileSync(
        path.join(sourceDirectory, entry.name),
        path.join(targetDirectory, entry.name),
      )
    }
  }

  removeProject(projectId: string): void {
    fs.rmSync(this.projectDirectory(projectId), { recursive: true, force: true })
  }

  private projectDirectory(projectId: string): string {
    if (!ASSET_ID_PATTERN.test(projectId)) {
      throw ApiError.notFound('项目不存在或已被删除')
    }
    return path.join(this.assetsDir, projectId)
  }
}
