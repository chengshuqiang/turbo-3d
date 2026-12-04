import * as THREE from 'three'
import { withGeometryDefaults } from '@3d-studio/shared'
import type { PrimitiveType, SceneObject } from '@3d-studio/shared'
import { PLANE_BASE_ROTATION_X } from '../constant'

/**
 * 按类型与可选参数创建基础几何体。
 * 新增几何体类型时必须同步 shared 的类型目录与本工厂，
 * TypeScript 的穷尽 switch 会在缺少分支时报错。
 */
export function createGeometry(
  type: PrimitiveType,
  parameters: SceneObject['geometry'] = {},
): THREE.BufferGeometry {
  const values = withGeometryDefaults(type, parameters)
  const value = (key: keyof typeof values): number => {
    const result = values[key]
    if (result === undefined) {
      throw new Error(`Missing geometry parameter: ${key}`)
    }
    return result
  }

  switch (type) {
    case 'box':
      return new THREE.BoxGeometry(value('width'), value('height'), value('depth'))
    case 'sphere':
      return new THREE.SphereGeometry(
        value('radius'),
        value('widthSegments'),
        value('heightSegments'),
      )
    case 'cylinder':
      return new THREE.CylinderGeometry(
        value('radiusTop'),
        value('radiusBottom'),
        value('height'),
        value('radialSegments'),
      )
    case 'plane':
      return new THREE.PlaneGeometry(value('width'), value('height'))
    case 'cone':
      return new THREE.ConeGeometry(value('radius'), value('height'), value('radialSegments'))
    case 'torus':
      return new THREE.TorusGeometry(
        value('radius'),
        value('tube'),
        value('radialSegments'),
        value('tubularSegments'),
      )
    case 'capsule':
      return new THREE.CapsuleGeometry(
        value('radius'),
        value('length'),
        value('capSegments'),
        value('radialSegments'),
      )
    case 'icosphere':
      return new THREE.IcosahedronGeometry(value('radius'), value('detail'))
    case 'dodecahedron':
      return new THREE.DodecahedronGeometry(value('radius'), value('detail'))
    case 'torusKnot':
      return new THREE.TorusKnotGeometry(
        value('radius'),
        value('tube'),
        value('tubularSegments'),
        value('radialSegments'),
        value('p'),
        value('q'),
      )
  }
}

/** 网格自身的基础旋转（与用户旋转叠加，不写入业务数据）。 */
export function getMeshBaseRotation(type: PrimitiveType): THREE.Euler {
  const rotationX = type === 'plane' || type === 'torus' ? PLANE_BASE_ROTATION_X : 0
  return new THREE.Euler(rotationX, 0, 0)
}

/** 平面需要双面渲染，否则从背面看会消失。 */
export function isDoubleSided(type: PrimitiveType): boolean {
  return type === 'plane'
}
