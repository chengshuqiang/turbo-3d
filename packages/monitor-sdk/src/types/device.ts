/**
 * 设备指纹：由稳定但低敏感度的浏览器信号派生。
 *
 * 刻意不采集 Canvas / WebGL / 字体 / 音频等可跨站关联的强指纹特征，
 * 也不包含 IP、Cookie、账号与请求内容；只用于在监控日志里区分设备与排查环境差异。
 */
export interface MonitorDevice {
  /** 指纹散列（16 位十六进制）：对下列归一化信号做 FNV-1a 单向散列。 */
  fingerprint: string
  /** 浏览器 UA，已裁剪长度并脱敏邮箱/长 ID。 */
  userAgent?: string
  /** navigator.platform。 */
  platform?: string
  /** navigator.language。 */
  language?: string
  /** IANA 时区，例如 Asia/Shanghai。 */
  timezone?: string
  /** 屏幕分辨率，例如 1920x1080。 */
  screen?: string
  /** 视口尺寸，例如 1280x720（不参与指纹散列，仅作参考）。 */
  viewport?: string
  /** 设备像素比。 */
  devicePixelRatio?: number
  /** 屏幕色深。 */
  colorDepth?: number
  /** 逻辑 CPU 核心数。 */
  hardwareConcurrency?: number
  /** 是否为触屏设备。 */
  touch: boolean
}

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
