import { describe, expect, it } from 'vitest'
import { sceneObjectSchema } from '../src/modules/projects/dto/project-dto.ts'

function buildImportedObject(nodePath?: string) {
  return {
    id: crypto.randomUUID(),
    name: '导入模型',
    type: 'importedMesh',
    assetId: crypto.randomUUID(),
    ...(nodePath === undefined ? {} : { nodePath }),
    visible: true,
    color: '#009b62',
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  }
}

function buildPrimitiveObject() {
  return {
    id: crypto.randomUUID(),
    name: '立方体',
    type: 'box',
    visible: true,
    color: '#009b62',
    geometry: { width: 1, height: 1, depth: 1 },
    transform: {
      position: { x: 0, y: 0.5, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
  }
}

describe('imported mesh node path contract', () => {
  it('accepts a node path that addresses a mesh inside the GLB', () => {
    expect(sceneObjectSchema.safeParse(buildImportedObject('0/3/1')).success).toBe(true)
    expect(sceneObjectSchema.safeParse(buildImportedObject()).success).toBe(true)
  })

  it('rejects node paths that are not child index chains', () => {
    for (const nodePath of ['', 'a', '0/a', '/0', '0/', '0 1']) {
      const result = sceneObjectSchema.safeParse(buildImportedObject(nodePath))
      expect(result.success, nodePath).toBe(false)
    }
  })

  it('rejects node paths on primitive objects', () => {
    const result = sceneObjectSchema.safeParse({ ...buildPrimitiveObject(), nodePath: '0' })
    expect(result.success).toBe(false)
  })
})
