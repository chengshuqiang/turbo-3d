import { describe, expect, it } from 'vitest'
import { SCALE_MAX, SCALE_MIN } from '@3d-studio/shared'
import {
  clampTransformValue,
  cloneSceneObject,
  createDefaultTransform,
} from '../../../src/utils/transform'

describe('transform 工具', () => {
  it('立方体默认落在网格平面上', () => {
    const transform = createDefaultTransform('box')
    expect(transform.position).toEqual({ x: 0, y: 0.5, z: 0 })
    expect(transform.rotation).toEqual({ x: 0, y: 0, z: 0 })
    expect(transform.scale).toEqual({ x: 1, y: 1, z: 1 })
  })

  it('平面默认贴地（y 为 0）', () => {
    expect(createDefaultTransform('plane').position.y).toBe(0)
  })

  it('按序号沿 X 轴错开，避免新对象完全重叠', () => {
    expect(createDefaultTransform('box', 0).position.x).toBe(0)
    expect(createDefaultTransform('box', 2).position.x).toBe(3)
  })

  it('缩放被收敛到合法区间，避免 0 或负数', () => {
    expect(clampTransformValue('scale', 0)).toBe(SCALE_MIN)
    expect(clampTransformValue('scale', -3)).toBe(SCALE_MIN)
    expect(clampTransformValue('scale', SCALE_MAX + 10)).toBe(SCALE_MAX)
    expect(clampTransformValue('scale', 2)).toBe(2)
  })

  it('旋转与位置不施加缩放区间限制', () => {
    expect(clampTransformValue('rotation', 90)).toBe(90)
    expect(clampTransformValue('position', -4.5)).toBe(-4.5)
  })

  it('cloneSceneObject 深拷贝变换，避免共享引用', () => {
    const source = {
      id: 'id-1',
      name: '立方体 1',
      type: 'box' as const,
      visible: true,
      color: '#5b8def',
      transform: createDefaultTransform('box'),
    }
    const clone = cloneSceneObject(source)
    expect(clone).toEqual(source)
    expect(clone).not.toBe(source)
    expect(clone.transform.position).not.toBe(source.transform.position)
  })
})
