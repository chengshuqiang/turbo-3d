/**
 * 设备指纹与设备画像。
 *
 * `MonitorDevice` 的字段定义在 `packages/shared`，与 monitor-api、monitor-dashboard 共用；
 * 本文件只保留 SDK 采集阶段使用、不需要跨端共享的入参类型。
 */

export type { MonitorDevice } from '@3d-studio/shared'

/** 指纹采集入参：从浏览器全局读取的原始信号，便于单测注入。 */
export interface DeviceSignals {
  userAgent?: string | undefined
  platform?: string | undefined
  language?: string | undefined
  timezone?: string | undefined
  screenWidth?: number | undefined
  screenHeight?: number | undefined
  viewportWidth?: number | undefined
  viewportHeight?: number | undefined
  devicePixelRatio?: number | undefined
  colorDepth?: number | undefined
  hardwareConcurrency?: number | undefined
  touch: boolean
}
