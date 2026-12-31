import { describe, expect, it } from 'vitest'
import type { MonitorEvent } from '@/types'
import { buildPageSessions, buildSnapshot, buildTrend, summarize } from '@/utils/aggregate'

function createEvent(overrides: Partial<MonitorEvent> = {}): MonitorEvent {
  return {
    id: Math.random().toString(36).slice(2),
    category: 'page',
    source: 'frontend',
    app: 'studio-web',
    appId: 'studio-web-01',
    environment: 'test',
    timestamp: new Date().toISOString(),
    ...overrides,
  }
}

describe('monitor dashboard aggregation', () => {
  it('summarizes page views, refreshes, errors and api failures', () => {
    const events: MonitorEvent[] = [
      createEvent({ page: { name: 'home', refreshCount: 0 } }),
      createEvent({
        page: { name: 'home', refreshCount: 2, leftAt: '2026-12-16T01:00:05.000Z' },
        durationMs: 4000,
      }),
      createEvent({ category: 'js-error', error: { name: 'TypeError', message: 'boom' } }),
      createEvent({
        category: 'resource-error',
        error: { name: 'ResourceError', message: 'load' },
      }),
      createEvent({ category: 'api', success: false, statusCode: 500 }),
      createEvent({ category: 'api', success: true, statusCode: 200 }),
    ]

    const summary = summarize(events)
    expect(summary.pageViews).toBe(2)
    expect(summary.uniquePages).toBe(1)
    expect(summary.refreshes).toBe(1)
    expect(summary.errorCount).toBe(2)
    expect(summary.jsErrors).toBe(1)
    expect(summary.resourceErrors).toBe(1)
    expect(summary.apiRequests).toBe(2)
    expect(summary.apiFailures).toBe(1)
    expect(summary.avgPageDurationMs).toBe(4000)
  })

  it('merges page session fields and averages stay duration', () => {
    const events: MonitorEvent[] = [
      createEvent({
        timestamp: '2026-12-16T02:00:00.000Z',
        page: { name: 'workspace', path: '/workspace', enteredAt: '2026-12-16T02:00:00.000Z' },
      }),
      createEvent({
        timestamp: '2026-12-16T02:10:00.000Z',
        page: {
          name: 'workspace',
          path: '/workspace',
          enteredAt: '2026-12-16T02:00:00.000Z',
          leftAt: '2026-12-16T02:10:00.000Z',
        },
        durationMs: 600_000,
      }),
      createEvent({
        timestamp: '2026-12-16T03:00:00.000Z',
        page: {
          name: 'workspace',
          path: '/workspace',
          enteredAt: '2026-12-16T03:00:00.000Z',
          leftAt: '2026-12-16T03:01:00.000Z',
          refreshAt: '2026-12-16T03:00:00.000Z',
          refreshCount: 1,
        },
        durationMs: 60_000,
      }),
    ]

    const [row] = buildPageSessions(events)
    expect(row?.name).toBe('workspace')
    expect(row?.visits).toBe(3)
    expect(row?.refreshCount).toBe(1)
    expect(row?.refreshAt).toBe('2026-12-16T03:00:00.000Z')
    expect(row?.avgDurationMs).toBe(330_000)
  })

  it('buckets events by hour and counts error events', () => {
    const now = Date.now()
    const events: MonitorEvent[] = [
      createEvent({ timestamp: new Date(now - 60_000).toISOString() }),
      createEvent({
        timestamp: new Date(now - 30_000).toISOString(),
        category: 'js-error',
        error: { name: 'Error', message: 'boom' },
      }),
    ]

    const trend = buildTrend(events, 1)
    expect(trend).toHaveLength(24)
    const totalEvents = trend.reduce((sum, point) => sum + point.events, 0)
    const totalErrors = trend.reduce((sum, point) => sum + point.errors, 0)
    expect(totalEvents).toBe(2)
    expect(totalErrors).toBe(1)
  })

  it('builds a snapshot with bounded rows', () => {
    const events = Array.from({ length: 30 }, (_unused, index) =>
      createEvent({
        timestamp: new Date(Date.now() - index * 1000).toISOString(),
        page: {
          name: `page-${index}`,
          enteredAt: new Date(Date.now() - index * 1000).toISOString(),
        },
      }),
    )

    const snapshot = buildSnapshot(events, 1)
    expect(snapshot.totalEvents).toBe(30)
    expect(snapshot.pageSessions.length).toBeLessThanOrEqual(12)
    expect(snapshot.errorRows).toHaveLength(0)
  })
})
