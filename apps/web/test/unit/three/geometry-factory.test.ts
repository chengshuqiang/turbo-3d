import { describe, expect, it } from 'vitest'
import { PRIMITIVE_TYPES, withGeometryDefaults } from '@3d-studio/shared'
import { createGeometry } from '../../../src/three/geometry-factory'

describe('createGeometry', () => {
  it.each(PRIMITIVE_TYPES)('builds a valid %s mesh', (type) => {
    const geometry = createGeometry(type)

    expect(geometry.getAttribute('position').count).toBeGreaterThan(0)
    expect(geometry.getAttribute('normal').count).toBeGreaterThan(0)

    geometry.dispose()
  })

  it('uses custom dimensions and segment counts', () => {
    const geometry = createGeometry(
      'box',
      withGeometryDefaults('box', {
        width: 3,
        height: 2,
        depth: 1,
      }),
    )
    geometry.computeBoundingBox()

    expect(geometry.boundingBox?.max.x).toBe(1.5)
    expect(geometry.boundingBox?.max.y).toBe(1)
    expect(geometry.boundingBox?.max.z).toBe(0.5)

    geometry.dispose()
  })
})
