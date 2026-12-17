/** Three.js 渲染层内部类型（SceneManager 与其调用方之间共享）。 */

import type { Group } from 'three'
import type { CameraState, Transform } from '@3d-studio/shared'
import type { SceneSelection } from '@/types'

/** SceneManager 内部维护的场景对象包装。 */
export interface ManagedObject {
  group: Group
  geometrySignature: string
  isReady: boolean
  /** 视觉来自 GLB 资源缓存，几何体/材质被多个对象共享，移除时不能释放。 */
  usesSharedAsset: boolean
}

/** 视口管理器初始化参数。 */
export interface SceneManagerOptions {
  container: HTMLElement
  canvas: HTMLCanvasElement
  /** 拾取结果回调；点击空白处回调 null。 */
  onSelect: (id: string | null) => void
  /** 用户结束一次视角操作后回调，用于把相机状态写回业务层。 */
  onCameraChange?: (state: CameraState) => void
  /** 视口 Gizmo 拖动结束时回传被编辑的节点（对象或组）与业务变换。 */
  onTransformChange?: (selection: SceneSelection, transform: Transform) => void
  loadAsset?: (assetId: string) => Promise<ArrayBuffer>
  onAssetError?: (objectId: string, error: Error) => void
}
