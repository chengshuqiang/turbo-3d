import { MAX_BEACON_PAYLOAD_BYTES } from '../constants.ts'

/** 传输层可注入依赖，便于在非浏览器环境与单测中替换实现。 */
export interface MonitorTransportOptions {
  /** 自定义 sendBeacon：返回 false 表示浏览器拒绝，需要降级。 */
  sendBeacon?: ((url: string, data: Blob) => boolean) | undefined
  /** 自定义 XHR 发送实现。 */
  xhr?: ((url: string, body: string) => Promise<boolean>) | undefined
  fetch?: typeof fetch | undefined
  XMLHttpRequest?: typeof XMLHttpRequest | undefined
  maxBeaconBytes?: number | undefined
}

/**
 * 上报通道：sendBeacon 优先（页面卸载阶段也能送达）；
 * 浏览器不支持或载荷超过 beacon 上限时降级 XMLHttpRequest；
 * 两者都不可用（如 SSR / 单测）时最后兜底注入的 fetch。
 */
export class MonitorTransport {
  private readonly beacon: ((url: string, data: Blob) => boolean) | undefined
  private readonly xhr: ((url: string, body: string) => Promise<boolean>) | undefined
  private readonly fetcher: typeof fetch | undefined
  private readonly maxBeaconBytes: number

  constructor(options: MonitorTransportOptions = {}) {
    this.beacon = options.sendBeacon ?? resolveNavigatorBeacon()
    this.xhr = options.xhr ?? resolveXhrSender(options.XMLHttpRequest)
    this.fetcher =
      options.fetch ??
      (typeof globalThis.fetch === 'function' ? globalThis.fetch.bind(globalThis) : undefined)
    this.maxBeaconBytes = options.maxBeaconBytes ?? MAX_BEACON_PAYLOAD_BYTES
  }

  async send(url: string, body: string): Promise<boolean> {
    if (byteLength(body) <= this.maxBeaconBytes && this.sendWithBeacon(url, body)) {
      return true
    }
    if (this.xhr && (await this.sendWithXhr(url, body))) {
      return true
    }
    return this.sendWithFetch(url, body)
  }

  private sendWithBeacon(url: string, body: string): boolean {
    if (!this.beacon) return false
    try {
      if (typeof Blob !== 'function') return false
      return this.beacon(url, new Blob([body], { type: 'application/json' }))
    } catch {
      return false
    }
  }

  private async sendWithXhr(url: string, body: string): Promise<boolean> {
    try {
      return await (this.xhr?.(url, body) ?? Promise.resolve(false))
    } catch {
      return false
    }
  }

  private async sendWithFetch(url: string, body: string): Promise<boolean> {
    if (!this.fetcher) return false
    try {
      const response = await this.fetcher(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        keepalive: true,
        body,
      })
      return response.ok
    } catch {
      return false
    }
  }
}

function byteLength(body: string): number {
  try {
    return new TextEncoder().encode(body).byteLength
  } catch {
    return body.length
  }
}

function resolveNavigatorBeacon(): ((url: string, data: Blob) => boolean) | undefined {
  try {
    if (typeof navigator === 'undefined' || typeof navigator.sendBeacon !== 'function') {
      return undefined
    }
    return (url, data) => navigator.sendBeacon(url, data)
  } catch {
    return undefined
  }
}

function resolveXhrSender(
  injected: typeof XMLHttpRequest | undefined,
): ((url: string, body: string) => Promise<boolean>) | undefined {
  const Xhr = injected ?? (typeof XMLHttpRequest === 'function' ? XMLHttpRequest : undefined)
  if (!Xhr) return undefined
  return (url, body) =>
    new Promise<boolean>((resolve) => {
      try {
        const request = new Xhr()
        request.open('POST', url, true)
        request.setRequestHeader('Content-Type', 'application/json')
        request.onload = () => resolve(request.status >= 200 && request.status < 300)
        request.onerror = () => resolve(false)
        request.ontimeout = () => resolve(false)
        request.send(body)
      } catch {
        resolve(false)
      }
    })
}
