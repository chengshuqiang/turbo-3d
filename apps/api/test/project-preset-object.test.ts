import { describe, expect, it } from 'vitest'
import { PRESET_MODELS } from '@3d-studio/shared'
import { sceneObjectSchema } from '@/modules/projects/dto/project-dto'

const PRESET_ID = PRESET_MODELS[0].id

function buildPresetObject(overrides: Record<string, unknown> = {}) {
  return {
    id: crypto.randomUUID(),
    name: '戏台·台基',
    type: 'presetMesh',
    presetId: PRESET_ID,
    visible: true,
    color: '#009b62',
    transform: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    ...overrides,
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

describe('preset mesh contract', () => {
  it('accepts a preset object that references a registered preset id', () => {
    expect(sceneObjectSchema.safeParse(buildPresetObject()).success).toBe(true)
  })

  it('rejects unknown or missing preset ids', () => {
    expect(
      sceneObjectSchema.safeParse(buildPresetObject({ presetId: 'unknown-preset' })).success,
    ).toBe(false)
    const { presetId: _removed, ...withoutPreset } = buildPresetObject()
    expect(sceneObjectSchema.safeParse(withoutPreset).success).toBe(false)
  })

  it('rejects preset objects that reference uploaded assets or primitive geometry', () => {
    expect(
      sceneObjectSchema.safeParse(buildPresetObject({ assetId: crypto.randomUUID() })).success,
    ).toBe(false)
    expect(sceneObjectSchema.safeParse(buildPresetObject({ nodePath: '0/1' })).success).toBe(false)
    expect(sceneObjectSchema.safeParse(buildPresetObject({ geometry: { width: 1 } })).success).toBe(
      false,
    )
  })

  it('rejects preset ids on other object types', () => {
    expect(
      sceneObjectSchema.safeParse({ ...buildPrimitiveObject(), presetId: PRESET_ID }).success,
    ).toBe(false)
    expect(
      sceneObjectSchema.safeParse({
        ...buildPresetObject(),
        type: 'importedMesh',
        presetId: PRESET_ID,
        assetId: crypto.randomUUID(),
      }).success,
    ).toBe(false)
  })
})
