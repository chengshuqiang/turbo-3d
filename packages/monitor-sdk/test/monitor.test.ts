import { afterEach, describe, expect, it, vi } from 'vitest'
import { BrowserMonitor } from '../src/core/browser-monitor.ts'
import { createEvent } from '../src/core/event-factory.ts'
import { createDeviceProfile } from '../src/utils/device.ts'
import type {
  MonitorEvent,
  MonitorOptions,
  RouterAdapter,
  StorageLike,
  VueAppAdapter,
} from '../src/types/index.ts'

const responseFetch: typeof fetch = async () => new Response(null, { status: 202 })

function createMonitor(
  overrides: Partial<MonitorOptions> = {},
  fetcher: typeof fetch = responseFetch,
): BrowserMonitor {
  return new BrowserMonitor({
    baseUrl: 'https://monitor.example',
    appName: 'studio-web',
    appId: 'studio-web-01',
    environment: 'test',
    fetch: fetcher,
    capturePerformance: false,
    captureErrors: false,
    ...overrides,
  })
}

function createSessionStorage(): StorageLike {
  const store = new Map<string, string>()
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value)
    },
    removeItem: (key) => {
      store.delete(key)
    },
  }
}

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

describe('BrowserMonitor', () => {
  it('records page enter, leave, refresh-free session fields, and tears down hooks', async () => {
    const windowTarget = new EventTarget()
    const documentTarget = Object.assign(new EventTarget(), {
      title: 'Studio',
      referrer: '',
      visibilityState: 'visible',
    })
    vi.stubGlobal('window', windowTarget)
    vi.stubGlobal('document', documentTarget)

    let afterEachCallback:
      | ((to: { path: string; name: string }, from: { path: string; name: string }) => void)
      | undefined
    const removeRouteHook = vi.fn()
    const router: RouterAdapter = {
      currentRoute: { value: { path: '/home', name: 'home' } },
      afterEach(callback) {
        afterEachCallback = callback
        return removeRouteHook
      },
    }
    const previousErrorHandler = vi.fn()
    const vueApp: VueAppAdapter = {
      config: { errorHandler: previousErrorHandler },
    }
    const sent: MonitorEvent[][] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }
    const monitor = createMonitor(
      { router, vueApp, batchSize: 20, reportIntervalMs: 60_000 },
      fetcher,
    )

    monitor.start()
    afterEachCallback?.(
      { path: '/settings?tab=profile', name: 'settings' },
      { path: '/home', name: 'home' },
    )
    windowTarget.dispatchEvent(new Event('pagehide'))
    monitor.stop()
    await monitor.flush()

    expect(sent.flat().map((event) => event.category)).toEqual([
      'page',
      'page',
      'route',
      'page',
      'page',
    ])
    expect(sent.flat()[0]?.page?.title).toBe('Studio')
    expect(sent.flat()[0]?.app).toBe('studio-web')
    expect(sent.flat()[0]?.appId).toBe('studio-web-01')
    expect(sent.flat()[0]?.page?.name).toBe('home')
    expect(sent.flat()[0]?.page?.enteredAt).toBeTypeOf('string')
    expect(sent.flat()[0]?.page?.refreshCount).toBe(0)
    expect(sent.flat()[1]?.page?.leftAt).toBeTypeOf('string')
    expect(sent.flat()[1]?.durationMs).toBeTypeOf('number')
    expect(sent.flat()[2]?.page?.path).toBe('/settings')
    expect(sent.flat()[4]?.durationMs).toBeTypeOf('number')
    expect(removeRouteHook).toHaveBeenCalledOnce()
    expect(vueApp.config.errorHandler).toBe(previousErrorHandler)
    expect(monitor.isStarted).toBe(false)
    documentTarget.dispatchEvent(new Event('visibilitychange'))
    expect(monitor.queueSize).toBe(0)
  })

  it('detects a page reload and records refresh time and count', async () => {
    const storage = createSessionStorage()
    const sent: MonitorEvent[][] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }

    const first = createMonitor({ sessionStorage: storage }, fetcher)
    first.start()
    first.stop()
    await first.flush()

    const second = createMonitor({ sessionStorage: storage }, fetcher)
    second.start()
    await second.flush()
    second.stop()
    await second.flush()

    const events = sent.flat()
    const reloadEvent = events[events.length - 1]
    expect(events.some((event) => event.page?.refreshAt)).toBe(true)
    expect(reloadEvent?.page?.refreshCount).toBe(1)
    expect(reloadEvent?.page?.refreshAt).toBeTypeOf('string')
  })

  it('splits queued api events into bounded batches at the monitor endpoint', async () => {
    const send = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(null, { status: 202 }),
    )
    const monitor = createMonitor({ batchSize: 2 }, send as typeof fetch)
    monitor.track({ category: 'api', method: 'GET', durationMs: 1, success: true })
    monitor.track({ category: 'api', method: 'GET', durationMs: 2, success: true })
    monitor.track({ category: 'api', method: 'GET', durationMs: 3, success: true })

    await monitor.flush()

    expect(send).toHaveBeenCalledTimes(2)
    const [url, init] = send.mock.calls[0] ?? []
    expect(url).toBe('https://monitor.example/api/v1/events')
    expect(init?.method).toBe('POST')
    expect(init?.credentials).toBe('omit')
    expect(JSON.parse(String(init?.body)).events).toHaveLength(2)
    expect(JSON.parse(String(send.mock.calls[1]?.[1]?.body)).events).toHaveLength(1)
  })

  it('drops the oldest event when the bounded queue is full', async () => {
    vi.stubGlobal('fetch', undefined)
    const sent: MonitorEvent[][] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }
    const monitor = createMonitor({ maxQueueSize: 2, batchSize: 20 }, fetcher)
    monitor.track({ category: 'api', method: 'GET', durationMs: 1, success: true })
    monitor.track({ category: 'api', method: 'GET', durationMs: 2, success: true })
    monitor.track({ category: 'api', method: 'GET', durationMs: 3, success: true })

    expect(monitor.queueSize).toBe(2)
    expect(monitor.droppedCount).toBe(1)
    await monitor.flush()
    expect(sent.flat().map((event) => event.durationMs)).toEqual([2, 3])
  })

  it('reports custom behavior immediately without waiting for a batch', async () => {
    const send = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(null, { status: 202 }),
    )
    const monitor = createMonitor({ batchSize: 20 }, send as typeof fetch)
    monitor.track({ category: 'custom', custom: { name: 'click' } })

    expect(send).toHaveBeenCalledOnce()
    expect(JSON.parse(String(send.mock.calls[0]?.[1]?.body)).events[0].custom?.name).toBe('click')
  })

  it('flushes api events when the local api batch reaches the configured threshold', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 200 })),
    )
    const send = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(null, { status: 202 }),
    )
    const monitor = createMonitor({ captureApi: true, apiBatchSize: 2 }, send as typeof fetch)

    monitor.start()
    const sendsAfterStart = send.mock.calls.length
    await globalThis.fetch('/one')
    await globalThis.fetch('/two')
    monitor.stop()
    await monitor.flush()

    expect(send.mock.calls.length).toBeGreaterThan(sendsAfterStart)
  })

  it('deduplicates identical errors within a session and reports them again in a new session', async () => {
    const windowTarget = new EventTarget()
    vi.stubGlobal('window', windowTarget)
    const storage = createSessionStorage()
    const sent: MonitorEvent[][] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }
    const rejection = () =>
      Object.assign(new Event('unhandledrejection'), { reason: new Error('boom') })

    const first = createMonitor({ captureErrors: true, sessionStorage: storage }, fetcher)
    first.start()
    windowTarget.dispatchEvent(rejection())
    windowTarget.dispatchEvent(rejection())
    first.stop()
    await first.flush()

    const firstErrors = sent.flat().filter((event) => event.category === 'js-error')
    expect(firstErrors).toHaveLength(1)
    expect(firstErrors[0]?.errorId).toMatch(/^[0-9a-f]{16}$/)
    const errorId = firstErrors[0]?.errorId

    sent.length = 0
    const second = createMonitor({ captureErrors: true, sessionStorage: storage }, fetcher)
    second.start()
    windowTarget.dispatchEvent(rejection())
    second.stop()
    await second.flush()
    expect(sent.flat().filter((event) => event.category === 'js-error')).toHaveLength(0)

    sent.length = 0
    const third = createMonitor(
      { captureErrors: true, sessionStorage: createSessionStorage() },
      fetcher,
    )
    third.start()
    windowTarget.dispatchEvent(rejection())
    third.stop()
    await third.flush()
    const thirdErrors = sent.flat().filter((event) => event.category === 'js-error')
    expect(thirdErrors).toHaveLength(1)
    expect(thirdErrors[0]?.errorId).toBe(errorId)
  })

  it('strips URL details, identifiers, secrets, and non-primitive custom fields', async () => {
    const sent: MonitorEvent[][] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }
    const monitor = createMonitor({}, fetcher)
    monitor.track({
      category: 'js-error',
      page: {
        title: 'Dashboard',
        path: '/projects/123?token=secret#section',
      },
      error: {
        name: 'Error',
        message: 'Failed https://example.test/api?token=secret',
      },
      custom: {
        name: 'action',
        properties: {
          token: 'secret',
          count: 3,
          enabled: true,
          invalid: { nested: true } as unknown as string,
        },
      },
    })
    await monitor.flush()
    const payload = JSON.stringify(sent)

    expect(sent[0]?.[0]?.page?.path).toBe('/projects/[id]')
    expect(sent[0]?.[0]?.custom?.properties).toEqual({ count: 3, enabled: true })
    expect(payload).not.toContain('secret')
    expect(payload).not.toContain('?token')
    expect(payload).not.toContain('#section')
  })

  it('classifies resource errors separately from JS errors', async () => {
    const windowTarget = new EventTarget()
    vi.stubGlobal('window', windowTarget)
    const sent: MonitorEvent[][] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }
    const monitor = createMonitor({ captureErrors: true }, fetcher)
    monitor.start()
    windowTarget.dispatchEvent(new Event('error'))
    vi.stubGlobal('Promise', Promise)
    monitor.stop()
    await monitor.flush()

    const resourceError = sent.flat().find((event) => event.category === 'resource-error')
    expect(resourceError?.error?.name).toBe('ResourceError')
  })

  it('records safe fetch timing and restores the wrapper on stop', async () => {
    const originalFetch: typeof fetch = async () => new Response(null, { status: 201 })
    vi.stubGlobal('fetch', originalFetch)
    const sent: MonitorEvent[][] = []
    const transport: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }
    const monitor = createMonitor({ captureApi: true }, transport)

    monitor.start()
    expect(globalThis.fetch).not.toBe(originalFetch)
    await globalThis.fetch('https://app.example/api/private?token=secret', {
      method: 'POST',
      body: 'form=secret',
    })
    monitor.stop()
    await monitor.flush()

    expect(globalThis.fetch).toBe(originalFetch)
    const apiEvent = sent.flat().find((event) => event.category === 'api')
    expect(apiEvent?.method).toBe('POST')
    expect(apiEvent?.statusCode).toBe(201)
    expect(apiEvent?.success).toBe(true)
    expect(JSON.stringify(sent)).not.toContain('secret')
    expect(JSON.stringify(sent)).not.toContain('app.example')
  })

  it('restores XMLHttpRequest prototype methods on stop', () => {
    class XhrStub {
      open(): void {}
      send(): void {}
    }
    const xhrType = XhrStub as unknown as typeof XMLHttpRequest
    const prototype = xhrType.prototype
    const originalOpen = prototype.open
    const originalSend = prototype.send
    const monitor = createMonitor({ captureApi: true, XMLHttpRequest: xhrType })

    monitor.start()
    expect(prototype.open).not.toBe(originalOpen)
    expect(prototype.send).not.toBe(originalSend)
    monitor.stop()

    expect(prototype.open).toBe(originalOpen)
    expect(prototype.send).toBe(originalSend)
  })

  it('attaches a device fingerprint to reported events', async () => {
    vi.stubGlobal('navigator', {
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0.0.0',
      platform: 'Win32',
      language: 'zh-CN',
      hardwareConcurrency: 8,
      maxTouchPoints: 0,
    })
    vi.stubGlobal('screen', { width: 1920, height: 1080, colorDepth: 24 })
    vi.stubGlobal(
      'window',
      Object.assign(new EventTarget(), {
        innerWidth: 1280,
        innerHeight: 720,
        devicePixelRatio: 2,
      }),
    )
    const sent: MonitorEvent[][] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }
    const monitor = createMonitor({ captureDevice: true, reportIntervalMs: 60_000 }, fetcher)

    monitor.start()
    monitor.track({ category: 'custom', custom: { name: 'fingerprint-check' } })
    monitor.stop()
    await monitor.flush()

    const events = sent.flat()
    expect(events.length).toBeGreaterThan(0)
    for (const event of events) {
      expect(event.device?.fingerprint).toMatch(/^[0-9a-f]{16}$/)
      expect(event.device?.platform).toBe('Win32')
      expect(event.device?.screen).toBe('1920x1080')
      expect(event.device?.viewport).toBe('1280x720')
      expect(event.device?.touch).toBe(false)
    }
  })

  it('skips device profiling when captureDevice is disabled', async () => {
    const sent: MonitorEvent[][] = []
    const fetcher: typeof fetch = async (_input, init) => {
      sent.push(JSON.parse(String(init?.body)).events as MonitorEvent[])
      return new Response(null, { status: 202 })
    }
    const monitor = createMonitor({ captureDevice: false }, fetcher)

    monitor.start()
    monitor.track({ category: 'custom', custom: { name: 'no-device' } })
    monitor.stop()
    await monitor.flush()

    expect(sent.flat().every((event) => event.device === undefined)).toBe(true)
  })
})

describe('device fingerprint', () => {
  const signals = {
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    platform: 'Win32',
    language: 'zh-CN',
    timezone: 'Asia/Shanghai',
    screenWidth: 1920,
    screenHeight: 1080,
    viewportWidth: 1280,
    viewportHeight: 720,
    devicePixelRatio: 2,
    colorDepth: 24,
    hardwareConcurrency: 8,
    touch: false,
  }

  it('derives a stable 16-char fingerprint from equivalent signals', () => {
    const first = createDeviceProfile(signals)
    const second = createDeviceProfile({ ...signals })

    expect(first.fingerprint).toBe(second.fingerprint)
    expect(first.fingerprint).toMatch(/^[0-9a-f]{16}$/)
    expect(createDeviceProfile({ ...signals, platform: 'MacIntel' }).fingerprint).not.toBe(
      first.fingerprint,
    )
  })

  it('redacts emails and drops out-of-range signals', () => {
    const device = createDeviceProfile({
      ...signals,
      userAgent: 'contact aaa@qq.com',
      screenWidth: 0,
      devicePixelRatio: 99,
      colorDepth: 999,
      hardwareConcurrency: 0,
      touch: true,
    })

    expect(device.userAgent).toContain('[redacted]')
    expect(device.userAgent).not.toContain('aaa@qq.com')
    expect(device.screen).toBeUndefined()
    expect(device.devicePixelRatio).toBeUndefined()
    expect(device.colorDepth).toBeUndefined()
    expect(device.hardwareConcurrency).toBeUndefined()
    expect(device.touch).toBe(true)
  })
})

describe('createEvent link identifiers', () => {
  const context = { source: 'frontend' as const, appName: 'studio-web', environment: 'test' }

  it('keeps sessionId and traceId instead of redacting them as UUIDs', () => {
    const event = createEvent(
      { category: 'custom', custom: { name: 'click' } },
      context,
      undefined,
      {
        sessionId: '3f4d2c1a-9b8e-4d7c-8a1b-2c3d4e5f6a7b',
        traceId: 'a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d',
      },
    )

    expect(event.sessionId).toBe('3f4d2c1a-9b8e-4d7c-8a1b-2c3d4e5f6a7b')
    expect(event.traceId).toBe('a1b2c3d4-e5f6-4a7b-8c9d-0e1f2a3b4c5d')
    expect(event.sessionId).not.toBe('[redacted]')
  })

  it('strips unsafe characters from link identifiers', () => {
    const event = createEvent(
      { category: 'custom', custom: { name: 'click' } },
      context,
      undefined,
      { sessionId: 'abc/<script>', traceId: '' },
    )

    expect(event.sessionId).toBe('abcscript')
    expect(event.traceId).toBeUndefined()
  })
})
