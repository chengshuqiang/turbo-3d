import { DAY_MS, HOUR_MS } from '@3d-studio/utils'
import {
  CATEGORY_LABELS,
  MAX_ERROR_ROWS,
  MAX_ERROR_TYPES,
  MAX_PAGE_ROWS,
  MAX_RANKING_ROWS,
  MAX_TREND_BUCKETS,
} from '@/constants'
import type {
  CategoryCount,
  ErrorRow,
  MonitorEvent,
  MonitorSnapshot,
  MonitorSource,
  MonitorSummary,
  NameCount,
  PageSessionRow,
  TrendPoint,
} from '@/types'

/** 趋势图横轴：小时桶 `MM-DD HH:00`，天桶 `MM-DD`。 */
function trendLabel(date: Date, granularity: 'hour' | 'day'): string {
  const iso = date.toISOString()
  return granularity === 'day' ? iso.slice(5, 10) : `${iso.slice(5, 10)} ${iso.slice(11, 13)}:00`
}

export function summarize(events: MonitorEvent[]): MonitorSummary {
  let pageViews = 0
  let refreshes = 0
  let jsErrors = 0
  let resourceErrors = 0
  let apiRequests = 0
  let apiFailures = 0
  let durationSum = 0
  let durationCount = 0
  const pages = new Set<string>()

  for (const event of events) {
    if (event.category === 'page') {
      pageViews += 1
      if ((event.page?.refreshCount ?? 0) > 0) refreshes += 1
      const name = event.page?.name ?? event.page?.path
      if (name) pages.add(name)
      if (typeof event.durationMs === 'number' && event.page?.leftAt) {
        durationSum += event.durationMs
        durationCount += 1
      }
    } else if (event.category === 'js-error') {
      jsErrors += 1
    } else if (event.category === 'resource-error') {
      resourceErrors += 1
    } else if (event.category === 'api') {
      apiRequests += 1
      if (event.success === false) apiFailures += 1
    }
  }

  return {
    pageViews,
    uniquePages: pages.size,
    refreshes,
    jsErrors,
    resourceErrors,
    errorCount: jsErrors + resourceErrors,
    apiRequests,
    apiFailures,
    avgPageDurationMs: durationCount > 0 ? Math.round(durationSum / durationCount) : 0,
  }
}

/** 页面生命周期汇总：最新一次会话的时间字段 + 访问次数 + 平均停留时长。 */
export function buildPageSessions(events: MonitorEvent[]): PageSessionRow[] {
  const ordered = [...events].sort((left, right) => left.timestamp.localeCompare(right.timestamp))
  const rows = new Map<
    string,
    { row: PageSessionRow; durationSum: number; durationCount: number }
  >()

  for (const event of ordered) {
    if (event.category !== 'page') continue
    const name = event.page?.name ?? event.page?.path
    if (!name) continue

    let entry = rows.get(name)
    if (!entry) {
      entry = {
        row: {
          key: name,
          name,
          path: '',
          refreshCount: 0,
          visits: 0,
          avgDurationMs: 0,
          lastSeen: event.timestamp,
        },
        durationSum: 0,
        durationCount: 0,
      }
      rows.set(name, entry)
    }

    const { row } = entry
    row.visits += 1
    row.lastSeen = event.timestamp
    if (event.page?.path) row.path = event.page.path
    if (event.page?.enteredAt) row.enteredAt = event.page.enteredAt
    if (event.page?.leftAt) row.leftAt = event.page.leftAt
    if (event.page?.refreshAt) row.refreshAt = event.page.refreshAt
    row.refreshCount = Math.max(row.refreshCount, event.page?.refreshCount ?? 0)
    if (typeof event.durationMs === 'number') {
      entry.durationSum += event.durationMs
      entry.durationCount += 1
    }
  }

  return [...rows.values()]
    .map(({ row, durationSum, durationCount }) => ({
      ...row,
      avgDurationMs: durationCount > 0 ? Math.round(durationSum / durationCount) : 0,
    }))
    .sort((left, right) => right.visits - left.visits)
}

/** 趋势：近 2 天按小时分桶，更长的区间按天分桶。 */
export function buildTrend(events: MonitorEvent[], days: number): TrendPoint[] {
  const granularity = days <= 2 ? 'hour' : 'day'
  const bucketMs = granularity === 'hour' ? HOUR_MS : DAY_MS
  const requested = granularity === 'hour' ? 24 : days
  const bucketCount = Math.max(1, Math.min(MAX_TREND_BUCKETS, requested))
  const bucketStart = (value: number) => Math.floor(value / bucketMs) * bucketMs
  const now = Date.now()
  const points: TrendPoint[] = []
  const buckets = new Map<number, TrendPoint>()

  for (let index = bucketCount - 1; index >= 0; index -= 1) {
    const time = bucketStart(now) - index * bucketMs
    const point: TrendPoint = {
      label: trendLabel(new Date(time), granularity),
      events: 0,
      errors: 0,
    }
    buckets.set(time, point)
    points.push(point)
  }

  for (const event of events) {
    const time = Date.parse(event.timestamp)
    if (!Number.isFinite(time)) continue
    const point = buckets.get(bucketStart(time))
    if (!point) continue
    point.events += 1
    if (event.category === 'js-error' || event.category === 'resource-error') point.errors += 1
  }

  return points
}

export function buildCategoryCounts(events: MonitorEvent[]): CategoryCount[] {
  const counts = new Map<CategoryCount['category'], number>()
  for (const event of events) {
    counts.set(event.category, (counts.get(event.category) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([category, count]) => ({ category, label: CATEGORY_LABELS[category], count }))
    .sort((left, right) => right.count - left.count)
}

export function buildErrorTypeCounts(events: MonitorEvent[]): NameCount[] {
  const counts = new Map<string, number>()
  for (const event of events) {
    if (event.category !== 'js-error' && event.category !== 'resource-error') continue
    const name = event.error?.name ?? 'Error'
    counts.set(name, (counts.get(name) ?? 0) + 1)
  }
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((left, right) => right.count - left.count)
    .slice(0, MAX_ERROR_TYPES)
}

export function buildErrorRows(
  events: MonitorEvent[],
  source?: MonitorSource,
  limit = MAX_ERROR_ROWS,
): ErrorRow[] {
  return events
    .filter(
      (event) =>
        (event.category === 'js-error' || event.category === 'resource-error') &&
        (!source || event.source === source),
    )
    .sort((left, right) => right.timestamp.localeCompare(left.timestamp))
    .slice(0, limit)
    .map((event) => ({
      key: event.id,
      category: event.category === 'resource-error' ? '资源异常' : 'JS 异常',
      source: event.source,
      name: event.error?.name ?? 'Error',
      message: event.error?.message ?? '',
      stack: event.error?.stack,
      page: event.page?.name ?? event.page?.path ?? '-',
      url: event.page?.url,
      traceId: event.traceId,
      app: event.app,
      appId: event.appId ?? '-',
      timestamp: event.timestamp,
    }))
}

export function buildSnapshot(events: MonitorEvent[], days: number): MonitorSnapshot {
  const pageSessions = buildPageSessions(events)
  return {
    totalEvents: events.length,
    summary: summarize(events),
    pageSessions: pageSessions.slice(0, MAX_PAGE_ROWS),
    trend: buildTrend(events, days),
    categoryCounts: buildCategoryCounts(events),
    errorTypeCounts: buildErrorTypeCounts(events),
    durationRanking: [...pageSessions]
      .filter((row) => row.avgDurationMs > 0)
      .sort((left, right) => right.avgDurationMs - left.avgDurationMs)
      .slice(0, MAX_RANKING_ROWS),
    errorRows: buildErrorRows(events),
    errorRowsBySource: {
      frontend: buildErrorRows(events, 'frontend'),
      backend: buildErrorRows(events, 'backend'),
    },
  }
}
