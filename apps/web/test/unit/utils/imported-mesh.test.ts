import { describe, expect, it } from 'vitest'
import { OBJECT_NAME_MAX_LENGTH } from '@3d-studio/shared'
import { createImportedSceneObjects } from '../../../src/utils/imported-mesh'

const ASSET_ID = '6f3c1a4e-3d2b-4a4f-9f0f-2c1b7d8e9a01'

describe('createImportedSceneObjects', () => {
  it('creates one editable object per mesh node', () => {
    const objects = createImportedSceneObjects(
      [
        { nodePath: '0', name: '车身', position: { x: 1, y: 2, z: 3 } },
        { nodePath: '1/0', name: '车轮', position: { x: -1, y: 0.5, z: 0 } },
      ],
      ASSET_ID,
      '汽车',
    )

    expect(objects).toHaveLength(2)
    expect(objects[0]).toMatchObject({
      name: '车身',
      type: 'importedMesh',
      assetId: ASSET_ID,
      nodePath: '0',
      visible: true,
    })
    expect(objects[0]?.transform.position).toEqual({ x: 1, y: 2, z: 3 })
    // 旋转与缩放在渲染时从资源重新计算，避免超出变换边界被截断。
    expect(objects[0]?.transform.rotation).toEqual({ x: 0, y: 0, z: 0 })
    expect(objects[0]?.transform.scale).toEqual({ x: 1, y: 1, z: 1 })
    expect(objects[1]?.nodePath).toBe('1/0')
    expect(new Set(objects.map((object) => object.id)).size).toBe(2)
  })

  it('falls back to the file name and keeps generated names unique', () => {
    const objects = createImportedSceneObjects(
      [
        { nodePath: '0', name: '', position: { x: 0, y: 0, z: 0 } },
        { nodePath: '1', name: '', position: { x: 0, y: 0, z: 0 } },
        { nodePath: '2', name: '车身', position: { x: 0, y: 0, z: 0 } },
        { nodePath: '3', name: '车身', position: { x: 0, y: 0, z: 0 } },
      ],
      ASSET_ID,
      '汽车',
    )

    expect(objects.map((object) => object.name)).toEqual(['汽车 1', '汽车 2', '车身', '车身 2'])
    expect(objects.every((object) => object.name.length <= OBJECT_NAME_MAX_LENGTH)).toBe(true)
  })

  it('clamps world positions into the persisted transform bounds', () => {
    const [object] = createImportedSceneObjects(
      [{ nodePath: '0', name: '远端网格', position: { x: 1e6, y: -1e6, z: 0 } }],
      ASSET_ID,
      '汽车',
    )

    expect(object?.transform.position.x).toBeLessThan(1e6)
    expect(object?.transform.position.y).toBeGreaterThan(-1e6)
  })
})
