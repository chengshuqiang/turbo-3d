import type { Vec3 } from '@3d-studio/shared'
import { NUMBER_PRECISION } from '../constant'

/** 限定数值范围，避免 NaN/Infinity 进入场景。 */
export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min
  }
  return Math.min(Math.max(value, min), max)
}

/** 四舍五入到指定小数位，消除浮点误差带来的长尾。 */
export function roundTo(value: number, precision: number = NUMBER_PRECISION): number {
  const factor = 10 ** precision
  return Math.round(value * factor) / factor
}

/** 构造 Vec3，缺省为原点。 */
export function createVec3(x = 0, y = 0, z = 0): Vec3 {
  return { x, y, z }
}

/** 复制一个 Vec3，避免多个对象共享同一引用。 */
export function cloneVec3(value: Vec3): Vec3 {
  return { x: value.x, y: value.y, z: value.z }
}

/** 比较两个 Vec3 是否在容差内相等。 */
export function isSameVec3(a: Vec3, b: Vec3, epsilon = 1e-6): boolean {
  return (
    Math.abs(a.x - b.x) < epsilon && Math.abs(a.y - b.y) < epsilon && Math.abs(a.z - b.z) < epsilon
  )
}

/** 以指定轴写回新 Vec3（不修改入参，便于触发响应式更新）。 */
export function withAxis(vec: Vec3, axis: 'x' | 'y' | 'z', value: number): Vec3 {
  return { ...vec, [axis]: value }
}

/** 展示用数字格式化：去掉多余的 0，保留可控精度。 */
export function formatNumber(value: number, precision: number = NUMBER_PRECISION): string {
  if (!Number.isFinite(value)) {
    return '—'
  }
  return String(roundTo(value, precision))
}
