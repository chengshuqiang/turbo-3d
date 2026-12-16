import type { EventSink } from '../core/context.js'
import type { Cleanup } from '../utils/dom.js'
import { noop } from '../utils/dom.js'
import { clampDuration, nowMs } from '../utils/time.js'

export interface NetworkCollectorOptions {
  sink: EventSink
  clock?: (() => number) | undefined
  fetch?: typeof fetch | undefined
  XMLHttpRequest?: typeof XMLHttpRequest | undefined
}

interface XhrRequestState {
  method: string
  startedAt: number
}

/** 采集 fetch / XMLHttpRequest 的耗时与状态；不读取请求体、响应体与 header。 */
export function collectNetwork(options: NetworkCollectorOptions): Cleanup {
  const cleanups = [patchFetch(options), patchXhr(options)]
  return () => {
    for (const cleanup of cleanups) cleanup()
  }
}

function recordApi(
  sink: EventSink,
  clock: () => number,
  method: string,
  startedAt: number,
  statusCode: number | undefined,
  success: boolean,
): void {
  sink.track({
    category: 'api',
    method,
    durationMs: clampDuration(clock() - startedAt),
    ...(typeof statusCode === 'number' ? { statusCode } : {}),
    success,
  })
}

function patchFetch(options: NetworkCollectorOptions): Cleanup {
  const target = globalThis as typeof globalThis & { fetch?: typeof fetch }
  const original = options.fetch ?? target.fetch
  if (typeof original !== 'function') return noop
  const clock = options.clock ?? nowMs
  const { sink } = options
  const wrapped: typeof fetch = function (
    this: typeof globalThis,
    input: RequestInfo | URL,
    init?: RequestInit,
  ): Promise<Response> {
    const startedAt = clock()
    const method =
      init?.method ??
      (typeof Request !== 'undefined' && input instanceof Request ? input.method : 'GET')
    let result: Promise<Response>
    try {
      result = original.call(this, input, init)
    } catch (error) {
      recordApi(sink, clock, method, startedAt, undefined, false)
      throw error
    }
    return result.then(
      (response) => {
        recordApi(sink, clock, method, startedAt, response.status, response.ok)
        return response
      },
      (error: unknown) => {
        recordApi(sink, clock, method, startedAt, undefined, false)
        throw error
      },
    )
  }
  try {
    target.fetch = wrapped
  } catch {
    return noop
  }
  return () => {
    if (target.fetch === wrapped) target.fetch = original
  }
}

function patchXhr(options: NetworkCollectorOptions): Cleanup {
  const Xhr = options.XMLHttpRequest ?? globalThis.XMLHttpRequest
  const prototype = Xhr?.prototype
  if (!prototype || typeof prototype.open !== 'function' || typeof prototype.send !== 'function') {
    return noop
  }
  const clock = options.clock ?? nowMs
  const { sink } = options
  const originalOpen = prototype.open
  const originalSend = prototype.send
  const states = new WeakMap<XMLHttpRequest, XhrRequestState>()
  const methods = new WeakMap<XMLHttpRequest, string>()

  const wrappedOpen: XMLHttpRequest['open'] = function (
    this: XMLHttpRequest,
    method: string,
    url: string | URL,
    async?: boolean,
    username?: string | null,
    password?: string | null,
  ): void {
    methods.set(this, typeof method === 'string' ? method : 'GET')
    originalOpen.call(this, method, url, async ?? true, username ?? null, password ?? null)
  }
  const wrappedSend: XMLHttpRequest['send'] = function (
    this: XMLHttpRequest,
    body?: Document | XMLHttpRequestBodyInit | null,
  ): void {
    const method = methods.get(this) ?? 'GET'
    const startedAt = clock()
    let onLoadEnd: (() => void) | undefined
    try {
      states.set(this, { method, startedAt })
      onLoadEnd = () => {
        const state = states.get(this)
        if (!state) return
        states.delete(this)
        recordApi(
          sink,
          clock,
          state.method,
          state.startedAt,
          this.status,
          this.status >= 200 && this.status < 400,
        )
      }
      this.addEventListener('loadend', onLoadEnd, { once: true })
    } catch {
      states.delete(this)
    }
    try {
      originalSend.call(this, body)
    } catch (error) {
      if (onLoadEnd) {
        try {
          this.removeEventListener('loadend', onLoadEnd)
        } catch {
          // 保留原始 send 抛出的错误。
        }
      }
      states.delete(this)
      recordApi(sink, clock, method, startedAt, undefined, false)
      throw error
    }
  }
  try {
    prototype.open = wrappedOpen
    prototype.send = wrappedSend
  } catch {
    if (prototype.open === wrappedOpen) prototype.open = originalOpen
    if (prototype.send === wrappedSend) prototype.send = originalSend
    return noop
  }
  return () => {
    if (prototype.open === wrappedOpen) prototype.open = originalOpen
    if (prototype.send === wrappedSend) prototype.send = originalSend
  }
}
