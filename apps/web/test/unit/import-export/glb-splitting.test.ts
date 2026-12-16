import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { collectGlbMeshes, findNodeByPath } from '../../../src/three/glb-file'

const material = new THREE.MeshStandardMaterial()

describe('GLB mesh splitting', () => {
  it('collects every mesh with its node path and world position', () => {
    const root = new THREE.Group()
    const body = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material)
    body.name = '车身'
    body.position.set(1, 2, 3)

    const wheelParent = new THREE.Group()
    wheelParent.position.set(10, 0, 0)
    const wheel = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material)
    wheel.name = '车轮'
    wheel.position.set(0, 1, 0)
    wheelParent.add(wheel)

    root.add(body, wheelParent)

    const inspection = collectGlbMeshes(root)
    expect(inspection.skippedSkinnedCount).toBe(0)
    expect(inspection.meshes).toEqual([
      { nodePath: '0', name: '车身', position: { x: 1, y: 2, z: 3 } },
      { nodePath: '1/0', name: '车轮', position: { x: 10, y: 1, z: 0 } },
    ])
  })

  it('skips skinned meshes because they depend on their bone hierarchy', () => {
    const root = new THREE.Group()
    root.add(new THREE.SkinnedMesh(new THREE.BoxGeometry(1, 1, 1), material))

    const inspection = collectGlbMeshes(root)
    expect(inspection.meshes).toEqual([])
    expect(inspection.skippedSkinnedCount).toBe(1)
  })

  it('locates nodes by path and rejects malformed or missing paths', () => {
    const root = new THREE.Group()
    const group = new THREE.Group()
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material)
    group.add(mesh)
    root.add(group)

    expect(findNodeByPath(root, '0/0')).toBe(mesh)
    expect(findNodeByPath(root, '1')).toBeNull()
    expect(findNodeByPath(root, '0/x')).toBeNull()
    expect(findNodeByPath(root, '0/9')).toBeNull()
  })
})
