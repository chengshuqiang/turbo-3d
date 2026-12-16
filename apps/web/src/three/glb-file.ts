import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { GlbInspection, GlbMeshDescriptor } from '@/types'

export function parseGlb(data: ArrayBuffer): Promise<GLTF> {
  return new Promise((resolve, reject) => {
    new GLTFLoader().parse(data, '', resolve, (error: unknown) =>
      reject(error instanceof Error ? error : new Error('GLB 模型解析失败')),
    )
  })
}

export async function exportGlb(objects: readonly THREE.Object3D[]): Promise<ArrayBuffer> {
  const root = new THREE.Group()
  for (const object of objects) {
    root.add(object.clone(true))
  }
  const result = await new GLTFExporter().parseAsync(root, { binary: true })
  if (!(result instanceof ArrayBuffer)) {
    throw new Error('GLB 导出器未返回二进制文件')
  }
  return result
}

/**
 * 按子节点索引链定位节点；路径与 `collectGlbMeshes` 的产物一一对应。
 * 资源内容变化导致路径失效时返回 null，由调用方上报错误。
 */
export function findNodeByPath(root: THREE.Object3D, nodePath: string): THREE.Object3D | null {
  let node: THREE.Object3D = root
  for (const segment of nodePath.split('/')) {
    const index = Number(segment)
    if (!Number.isInteger(index) || index < 0) {
      return null
    }
    const child = node.children[index]
    if (!child) {
      return null
    }
    node = child
  }
  return node
}

/**
 * 扫描场景中的全部网格，供导入时拆分为独立对象。
 *
 * 位置取世界坐标：拆分后父级变换不再存在，必须在导入时烘平到对象变换里。
 * 蒙皮网格依赖骨骼层级，单独取出会丢失姿态，因此跳过并计数。
 */
export function collectGlbMeshes(scene: THREE.Object3D): GlbInspection {
  scene.updateWorldMatrix(true, true)
  const meshes: GlbMeshDescriptor[] = []
  const position = new THREE.Vector3()
  const quaternion = new THREE.Quaternion()
  const scale = new THREE.Vector3()
  let skippedSkinnedCount = 0

  const visit = (node: THREE.Object3D, path: string): void => {
    node.children.forEach((child, index) => {
      const childPath = path === '' ? String(index) : `${path}/${index}`
      if (child instanceof THREE.SkinnedMesh) {
        skippedSkinnedCount += 1
      } else if (child instanceof THREE.Mesh) {
        child.matrixWorld.decompose(position, quaternion, scale)
        meshes.push({
          nodePath: childPath,
          name: child.name,
          position: { x: position.x, y: position.y, z: position.z },
        })
      }
      visit(child, childPath)
    })
  }

  visit(scene, '')
  return { meshes, skippedSkinnedCount }
}
