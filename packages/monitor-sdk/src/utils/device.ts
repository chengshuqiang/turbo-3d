import {
  FINGERPRINT_HASH_SEED,
  MAX_DEVICE_COLOR_DEPTH,
  MAX_DEVICE_DIMENSION,
  MAX_DEVICE_HARDWARE_CONCURRENCY,
  MAX_DEVICE_LANGUAGE_LENGTH,
  MAX_DEVICE_PIXEL_RATIO,
  MAX_DEVICE_PLATFORM_LENGTH,
  MAX_DEVICE_TIMEZONE_LENGTH,
  MAX_DEVICE_USER_AGENT_LENGTH,
} from '../constants.js'
import type { DeviceSignals, MonitorDevice } from '../types/device.js'
import { sanitizeText } from './privacy.js'

const FNV_OFFSET_BASIS = 0xcbf29ce484222325n
const FNV_PRIME = 0x100000001b3n
const UINT64_MASK = 0xffffffffffffffffn

/** FNV-1a 64 位散列，输出 16 位十六进制；单向且与输入顺序强相关。 */
export function hashDeviceSignals(signals: readonly string[]): string {
  const input = signals.join('|')
  let hash = FNV_OFFSET_BASIS
  for (let index = 0; index < input.length; index += 1) {
    hash ^= BigInt(input.charCodeAt(index))
    hash = (hash * FNV_PRIME) & UINT64_MASK
  }
  return hash.toString(16).padStart(16, '0')
}

function boundedInteger(value: number | undefined, min: number, max: number): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined
  const rounded = Math.round(value)
  return rounded < min || rounded > max ? undefined : rounded
}

function boundedRatio(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined
  if (value > MAX_DEVICE_PIXEL_RATIO) return undefined
  return Math.round(value * 100) / 100
}

function dimensionText(width: number | undefined, height: number | undefined): string | undefined {
  const safeWidth = boundedInteger(width, 1, MAX_DEVICE_DIMENSION)
  const safeHeight = boundedInteger(height, 1, MAX_DEVICE_DIMENSION)
  return safeWidth === undefined || safeHeight === undefined
    ? undefined
    : `${safeWidth}x${safeHeight}`
}

/**
 * 把原始信号归一化成上报用的设备画像。
 * 指纹只由稳定信号（UA、平台、语言、时区、屏幕、色深、像素比、核心数、触屏）派生，
 * 视口尺寸会随窗口变化，只做参考字段，不参与散列。
 */
export function createDeviceProfile(signals: DeviceSignals): MonitorDevice {
  const userAgent = sanitizeText(signals.userAgent, MAX_DEVICE_USER_AGENT_LENGTH)
  const platform = sanitizeText(signals.platform, MAX_DEVICE_PLATFORM_LENGTH)
  const language = sanitizeText(signals.language, MAX_DEVICE_LANGUAGE_LENGTH)
  const timezone = sanitizeText(signals.timezone, MAX_DEVICE_TIMEZONE_LENGTH)
  const screen = dimensionText(signals.screenWidth, signals.screenHeight)
  const viewport = dimensionText(signals.viewportWidth, signals.viewportHeight)
  const devicePixelRatio = boundedRatio(signals.devicePixelRatio)
  const colorDepth = boundedInteger(signals.colorDepth, 1, MAX_DEVICE_COLOR_DEPTH)
  const hardwareConcurrency = boundedInteger(
    signals.hardwareConcurrency,
    1,
    MAX_DEVICE_HARDWARE_CONCURRENCY,
  )

  const fingerprint = hashDeviceSignals([
    FINGERPRINT_HASH_SEED,
    userAgent,
    platform,
    language,
    timezone,
    screen ?? '',
    devicePixelRatio?.toString() ?? '',
    colorDepth?.toString() ?? '',
    hardwareConcurrency?.toString() ?? '',
    signals.touch ? 'touch' : 'pointer',
  ])

  const device: MonitorDevice = { fingerprint, touch: signals.touch }
  if (userAgent) device.userAgent = userAgent
  if (platform) device.platform = platform
  if (language) device.language = language
  if (timezone) device.timezone = timezone
  if (screen) device.screen = screen
  if (viewport) device.viewport = viewport
  if (devicePixelRatio !== undefined) device.devicePixelRatio = devicePixelRatio
  if (colorDepth !== undefined) device.colorDepth = colorDepth
  if (hardwareConcurrency !== undefined) device.hardwareConcurrency = hardwareConcurrency
  return device
}

/** 读取浏览器全局信号；非浏览器环境或读取失败时返回 undefined。 */
export function collectDeviceSignals(): DeviceSignals | undefined {
  try {
    const navigatorLike = typeof navigator === 'undefined' ? undefined : navigator
    const screenLike = typeof screen === 'undefined' ? undefined : screen
    if (!navigatorLike && !screenLike) return undefined
    return {
      userAgent: navigatorLike?.userAgent,
      platform: navigatorLike?.platform,
      language: navigatorLike?.language,
      timezone:
        typeof Intl === 'undefined' ? undefined : Intl.DateTimeFormat().resolvedOptions().timeZone,
      screenWidth: screenLike?.width,
      screenHeight: screenLike?.height,
      viewportWidth: typeof window === 'undefined' ? undefined : window.innerWidth,
      viewportHeight: typeof window === 'undefined' ? undefined : window.innerHeight,
      devicePixelRatio: typeof window === 'undefined' ? undefined : window.devicePixelRatio,
      colorDepth: screenLike?.colorDepth,
      hardwareConcurrency: navigatorLike?.hardwareConcurrency,
      touch: (navigatorLike?.maxTouchPoints ?? 0) > 0,
    }
  } catch {
    return undefined
  }
}

/** 采集并生成设备画像；环境不支持时返回 undefined。 */
export function resolveDeviceProfile(): MonitorDevice | undefined {
  const signals = collectDeviceSignals()
  return signals ? createDeviceProfile(signals) : undefined
}
