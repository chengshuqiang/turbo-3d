import { describe, expect, it } from 'vitest'
import { clamp, formatNumber, isSameVec3, roundTo, withAxis } from '../../../src/utils/vector'

describe('vector 工具', () => {
  it('clamp 收敛越界值与非法数字', () => {
    expect(clamp(5, 0, 10)).toBe(5)
    expect(clamp(-1, 0, 10)).toBe(0)
    expect(clamp(11, 0, 10)).toBe(10)
    expect(clamp(Number.NaN, 2, 10)).toBe(2)
    expect(clamp(Number.POSITIVE_INFINITY, 2, 10)).toBe(2)
  })

  it('roundTo 按精度四舍五入', () => {
    expect(roundTo(1.23456, 2)).toBe(1.23)
    expect(roundTo(1.23556, 3)).toBe(1.236)
    expect(roundTo(-1.23456, 2)).toBe(-1.23)
  })

  it('withAxis 返回新对象且不修改原值', () => {
    const source = { x: 1, y: 2, z: 3 }
    const next = withAxis(source, 'y', 9)
    expect(next).toEqual({ x: 1, y: 9, z: 3 })
    expect(source.y).toBe(2)
    expect(next).not.toBe(source)
  })

  it('isSameVec3 在容差内视为相等', () => {
    const a = { x: 1, y: 2, z: 3 }
    expect(isSameVec3(a, { x: 1, y: 2, z: 3 })).toBe(true)
    expect(isSameVec3(a, { x: 1.0000001, y: 2, z: 3 })).toBe(true)
    expect(isSameVec3(a, { x: 1.01, y: 2, z: 3 })).toBe(false)
  })

  it('formatNumber 去除尾随 0 并对非法数字返回占位符', () => {
    expect(formatNumber(2.3456)).toBe('2.35')
    expect(formatNumber(5)).toBe('5')
    expect(formatNumber(Number.NaN)).toBe('—')
  })
})
