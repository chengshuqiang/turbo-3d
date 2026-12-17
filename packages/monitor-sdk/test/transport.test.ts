import { describe, expect, it, vi } from 'vitest'
import { MonitorTransport } from '../src/core/transport.ts'

const endpoint = 'https://monitor.example/api/v1/events'
const body = JSON.stringify({ events: [{ id: 'event-1' }] })

describe('MonitorTransport', () => {
  it('prefers sendBeacon when the browser accepts the payload', async () => {
    const beacon = vi.fn(() => true)
    const xhr = vi.fn(async () => true)
    const fetcher = vi.fn(async () => new Response(null, { status: 202 }))
    const transport = new MonitorTransport({
      sendBeacon: beacon,
      xhr,
      fetch: fetcher as typeof fetch,
    })

    expect(await transport.send(endpoint, body)).toBe(true)
    expect(beacon).toHaveBeenCalledOnce()
    expect(xhr).not.toHaveBeenCalled()
    expect(fetcher).not.toHaveBeenCalled()
  })

  it('falls back to XMLHttpRequest when sendBeacon declines the payload', async () => {
    const beacon = vi.fn(() => false)
    const xhr = vi.fn(async () => true)
    const transport = new MonitorTransport({ sendBeacon: beacon, xhr })

    expect(await transport.send(endpoint, body)).toBe(true)
    expect(beacon).toHaveBeenCalledOnce()
    expect(xhr).toHaveBeenCalledWith(endpoint, body)
  })

  it('skips sendBeacon when the payload exceeds the beacon limit', async () => {
    const beacon = vi.fn(() => true)
    const xhr = vi.fn(async () => true)
    const transport = new MonitorTransport({ sendBeacon: beacon, xhr, maxBeaconBytes: 8 })

    expect(await transport.send(endpoint, body)).toBe(true)
    expect(beacon).not.toHaveBeenCalled()
    expect(xhr).toHaveBeenCalledOnce()
  })

  it('falls back to fetch when both beacon and XHR are unavailable', async () => {
    const fetcher = vi.fn(async () => new Response(null, { status: 202 }))
    const transport = new MonitorTransport({ fetch: fetcher as typeof fetch })

    expect(await transport.send(endpoint, body)).toBe(true)
    expect(fetcher).toHaveBeenCalledWith(
      endpoint,
      expect.objectContaining({
        method: 'POST',
        credentials: 'omit',
        keepalive: true,
        body,
      }),
    )
  })

  it('reports failure when every channel fails', async () => {
    const transport = new MonitorTransport({
      sendBeacon: () => false,
      xhr: async () => false,
      fetch: (async () => new Response(null, { status: 503 })) as typeof fetch,
    })

    expect(await transport.send(endpoint, body)).toBe(false)
  })
})
