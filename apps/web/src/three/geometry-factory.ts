import * as THREE from 'three'
import type { PrimitiveType } from '@3d-studio/shared'
import {
  CYLINDER_RADIAL_SEGMENTS,
  PLANE_BASE_ROTATION_X,
  PRIMITIVE_SIZE,
  SPHERE_HEIGHT_SEGMENTS,
  SPHERE_WIDTH_SEGMENTS,
} from '../constant'

const HALF_SIZE = PRIMITIVE_SIZE / 2

/**
 * 按类型创建基础几何体。
 * 新增几何体类型时必须同步 shared 的 `PRIMITIVE_TYPES`、`PRIMITIVE_LABELS` 与本工厂，
 * TypeScript 的穷尽 switch 会在缺少分支时报错。
 */
export function createGeometry(type: PrimitiveType): THREE.BufferGeometry {
  switch (type) {
    case 'box':
      return new THREE.BoxGeometry(PRIMITIVE_SIZE, PRIMITIVE_SIZE, PRIMITIVE_SIZE)
    case 'sphere':
      return new THREE.SphereGeometry(HALF_SIZE, SPHERE_WIDTH_SEGMENTS, SPHERE_HEIGHT_SEGMENTS)
    case 'cylinder':
      return new THREE.CylinderGeometry(
        HALF_SIZE,
        HALF_SIZE,
        PRIMITIVE_SIZE,
        CYLINDER_RADIAL_SEGMENTS,
      )
    case 'plane':
      return new THREE.PlaneGeometry(PRIMITIVE_SIZE, PRIMITIVE_SIZE)
  }
}

/** 网格自身的基础旋转（与用户旋转叠加，不写入业务数据）。 */
export function getMeshBaseRotation(type: PrimitiveType): THREE.Euler {
  return new THREE.Euler(type === 'plane' ? PLANE_BASE_ROTATION_X : 0, 0, 0)
}

/** 平面需要双面渲染，否则从背面看会消失。 */
export function isDoubleSided(type: PrimitiveType): boolean {
  return type === 'plane'
}
