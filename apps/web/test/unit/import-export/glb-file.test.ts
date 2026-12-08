import * as THREE from 'three'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { exportGlb, parseGlb } from '../../../src/three/glb-file'

class NodeFileReader {
  result: ArrayBuffer | string | null = null
  onloadend: (() => void) | null = null

  readAsArrayBuffer(blob: Blob): void {
    void blob.arrayBuffer().then((result) => {
      this.result = result
      this.onloadend?.()
    })
  }

  readAsDataURL(blob: Blob): void {
    void blob.arrayBuffer().then((result) => {
      this.result = `data:${blob.type};base64,${Buffer.from(result).toString('base64')}`
      this.onloadend?.()
    })
  }
}

describe('GLB scene files', () => {
  beforeEach(() => {
    vi.stubGlobal('FileReader', NodeFileReader)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('exports a model and parses the exported GLB back into geometry', async () => {
    const model = new THREE.Mesh(
      new THREE.BoxGeometry(1, 2, 3),
      new THREE.MeshStandardMaterial({ color: '#009b62' }),
    )
    model.position.set(2, 3, 4)

    const binary = await exportGlb([model])
    expect(new TextDecoder().decode(new Uint8Array(binary, 0, 4))).toBe('glTF')

    const loaded = await parseGlb(binary)
    const meshes: THREE.Mesh[] = []
    loaded.scene.traverse((node) => {
      if (node instanceof THREE.Mesh) {
        meshes.push(node)
      }
    })
    expect(meshes).toHaveLength(1)
    expect(meshes[0]?.position.toArray()).toEqual([2, 3, 4])
  })

  it('rejects invalid GLB data', async () => {
    await expect(parseGlb(new ArrayBuffer(8))).rejects.toThrow()
  })
})
