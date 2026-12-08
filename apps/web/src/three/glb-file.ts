import * as THREE from 'three'
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'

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
