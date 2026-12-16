import { describe, expect, it } from 'vitest'
import { PROJECT_TEMPLATES, createProjectTemplateScene } from '@3d-studio/shared'

describe('project templates', () => {
  it('creates editable scenes with unique IDs and valid cameras', () => {
    for (const template of PROJECT_TEMPLATES) {
      let nextId = 0
      const scene = createProjectTemplateScene(template.id, () => `template-id-${++nextId}`)
      const ids = scene.objects.map((object) => object.id)

      expect(new Set(ids).size).toBe(ids.length)
      expect(scene.camera.position.x).toBeTypeOf('number')
      expect(scene.camera.target.z).toBeTypeOf('number')

      if (template.id === 'blank') {
        expect(scene.objects).toHaveLength(0)
      } else {
        expect(scene.objects.length).toBeGreaterThan(0)
      }

      for (const object of scene.objects) {
        expect(object.name.trim()).not.toBe('')
        expect(object.visible).toBe(true)
        expect(object.color).toMatch(/^#[0-9a-f]{6}$/i)
      }
    }
  })
})
