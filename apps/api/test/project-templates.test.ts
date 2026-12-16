import { describe, expect, it } from 'vitest'
import { PROJECT_TEMPLATES, createProjectTemplateScene } from '@3d-studio/shared'
import { sceneObjectSchema } from '../src/modules/projects/dto/project-dto.js'

describe('project template contract', () => {
  it('every template object passes the API scene object schema', () => {
    for (const template of PROJECT_TEMPLATES) {
      const scene = createProjectTemplateScene(template.id, () => crypto.randomUUID())
      for (const object of scene.objects) {
        const result = sceneObjectSchema.safeParse(object)
        expect(result.success, `${template.id}: ${object.name}`).toBe(true)
      }
    }
  })
})
