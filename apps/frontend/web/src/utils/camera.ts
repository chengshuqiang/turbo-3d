import type { CameraState } from '@3d-studio/shared'
import { CAMERA_DEFAULT_POSITION, CAMERA_DEFAULT_TARGET, CAMERA_STATE_PRECISION } from '@/constant'
import { isSameVec3, roundTo } from '@/utils/vector'

/**
 * 默认视角状态。
 *
 * 状态层用 `camera === null` 表示「仍处于默认视角」，因此比较时必须以默认值为基准，
 * 否则场景初始化时 OrbitControls 上报的默认视角会被误判为用户操作。
 */
export function createDefaultCameraState(): CameraState {
  return {
    position: { ...CAMERA_DEFAULT_POSITION },
    target: { ...CAMERA_DEFAULT_TARGET },
  }
}

/** 收敛 OrbitControls 产生的浮点长尾，保证同一视角的比较结果稳定。 */
export function normalizeCameraState(state: CameraState): CameraState {
  const { position, target } = state
  return {
    position: {
      x: roundTo(position.x, CAMERA_STATE_PRECISION),
      y: roundTo(position.y, CAMERA_STATE_PRECISION),
      z: roundTo(position.z, CAMERA_STATE_PRECISION),
    },
    target: {
      x: roundTo(target.x, CAMERA_STATE_PRECISION),
      y: roundTo(target.y, CAMERA_STATE_PRECISION),
      z: roundTo(target.z, CAMERA_STATE_PRECISION),
    },
  }
}

/** 比较两个相机状态是否一致（位置与视点都需要相同）。 */
export function isSameCameraState(a: CameraState, b: CameraState): boolean {
  return isSameVec3(a.position, b.position) && isSameVec3(a.target, b.target)
}
