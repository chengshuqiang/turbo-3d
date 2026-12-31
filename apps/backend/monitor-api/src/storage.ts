import { createReadStream } from 'node:fs'
import { appendFile, mkdir, readdir, rmdir, stat, unlink } from 'node:fs/promises'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { DAY_MS, HOUR_MS, dateOffset, daySpan, isValidDate, utcDate } from '@3d-studio/utils'
import pino from 'pino'
import type { Logger } from 'pino'
import { MonitorApiError } from '@/api-error'
import {
  MAX_AGGREGATE_BUCKETS,
  MAX_LOG_FILES_PER_TYPE,
  MAX_QUERY_DAYS,
  SLOW_API_THRESHOLD_MS,
} from '@/constants'
import type { MonitorAggregatePoint, MonitorEvent } from '@/types/domain'
import type { AggregateQuery, AggregateResult, EventQuery, EventQueryResult } from '@/types/query'
import type {
  LogEntry,
  LogFields,
  LogSeverity,
  PinoDestination,
  StorageOptions,
} from '@/types/storage'
import { increment, toCounts } from '@/utils/aggregate'
import { resolveBrowserName } from '@/utils/user-agent'

export class MonitorStorage {
  private readonly locks = new Map<string, Promise<void>>()
  private readonly loggers = new Map<string, LogEntry>()
  private lastDataCleanupDate = ''

  constructor(private readonly options: StorageOptions) {}

  /** 关闭所有日志文件句柄；Windows 下必须先关闭才能清理测试目录或轮转旧文件。 */
  async close(): Promise<void> {
    await Promise.allSettled([...this.locks.values()])
    for (const entry of this.loggers.values()) this.closeEntry(entry)
    this.loggers.clear()
    await new Promise<void>((resolve) => setImmediate(resolve))
  }

  private closeEntry(entry: LogEntry): void {
    try {
      entry.destination.flushSync?.()
    } catch {
      // 关闭阶段忽略刷新错误，避免阻断进程退出。
    }
    try {
      entry.destination.end?.()
    } catch {
      // 句柄可能已被底层关闭。
    }
  }

  private closeLoggersForType(type: string, exceptKey?: string): void {
    for (const [key, entry] of this.loggers) {
      if (key.startsWith(`${type}:`) && key !== exceptKey) {
        this.closeEntry(entry)
        this.loggers.delete(key)
      }
    }
  }

  async initialize(): Promise<void> {
    await Promise.all([
      mkdir(this.options.dataDir, { recursive: true, mode: 0o700 }),
      mkdir(this.options.logDir, { recursive: true, mode: 0o700 }),
    ])
    await this.cleanup()
  }

  async isHealthy(): Promise<boolean> {
    try {
      const [dataDirectory, logDirectory] = await Promise.all([
        stat(this.options.dataDir),
        stat(this.options.logDir),
      ])
      return dataDirectory.isDirectory() && logDirectory.isDirectory()
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return false
      throw error
    }
  }

  async appendEvents(events: MonitorEvent[], receivedAt = new Date()): Promise<void> {
    const date = utcDate(receivedAt)
    if (date !== this.lastDataCleanupDate) {
      await this.cleanupDateDirectories(
        this.options.dataDir,
        this.options.dataRetentionDays,
        receivedAt,
      )
      this.lastDataCleanupDate = date
    }
    const file = path.join(this.options.dataDir, date, 'events.jsonl')
    await mkdir(path.dirname(file), { recursive: true, mode: 0o700 })
    const lines =
      events
        .map((event) => JSON.stringify({ ...event, receivedAt: receivedAt.toISOString() }))
        .join('\n') + '\n'
    await this.withFileLock(file, async () => {
      let existingBytes = 0
      try {
        existingBytes = (await stat(file)).size
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
      }
      if (existingBytes + Buffer.byteLength(lines, 'utf8') > this.options.maxDailyDataBytes) {
        throw new MonitorApiError(507, 'DAILY_STORAGE_LIMIT', 'Daily event storage limit reached')
      }
      await appendFile(file, lines, { encoding: 'utf8', flag: 'a', mode: 0o600 })
    })
  }

  async queryEvents(query: EventQuery): Promise<EventQueryResult> {
    if (!isValidDate(query.from) || !isValidDate(query.to) || query.from > query.to) {
      throw new Error('Invalid date range')
    }
    if (daySpan(query.from, query.to) > MAX_QUERY_DAYS) {
      throw new Error('Date range exceeds the maximum query window')
    }

    const found: MonitorEvent[] = []
    for (let day = query.from; day <= query.to; day = dateOffset(day, 1)) {
      const file = path.join(this.options.dataDir, day, 'events.jsonl')
      try {
        await stat(file)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue
        throw error
      }
      const input = createInterface({
        input: createReadStream(file, { encoding: 'utf8' }),
        crlfDelay: Infinity,
      })
      for await (const line of input) {
        if (line.length === 0) continue
        let entry: unknown
        try {
          entry = JSON.parse(line)
        } catch {
          throw new Error(`Corrupt monitor event file for ${day}`)
        }
        if (entry === null || typeof entry !== 'object' || !('receivedAt' in entry)) {
          throw new Error(`Invalid monitor event file for ${day}`)
        }
        const { receivedAt, ...event } = entry as Record<string, unknown>
        if (
          typeof receivedAt !== 'string' ||
          (query.category && event.category !== query.category) ||
          (query.source && event.source !== query.source) ||
          (query.app && event.app !== query.app)
        )
          continue
        found.push(event as unknown as MonitorEvent)
        if (found.length > query.limit + 1) found.shift()
      }
    }
    const newestFirst = found.reverse()
    return { events: newestFirst.slice(0, query.limit), hasMore: newestFirst.length > query.limit }
  }

  /**
   * 服务端聚合：把趋势与多维分布的计算下沉到存储层，减少大屏拉取的原始事件量。
   * 时间桶按 UTC 对齐，`hour` 粒度要求区间不超过 `MAX_AGGREGATE_BUCKETS` 个桶。
   */
  async aggregateEvents(query: AggregateQuery): Promise<AggregateResult> {
    if (!isValidDate(query.from) || !isValidDate(query.to) || query.from > query.to) {
      throw new Error('Invalid date range')
    }
    if (daySpan(query.from, query.to) > MAX_QUERY_DAYS) {
      throw new Error('Date range exceeds the maximum query window')
    }

    const bucketMs = query.bucket === 'hour' ? HOUR_MS : DAY_MS
    const start = Date.parse(`${query.from}T00:00:00.000Z`)
    const end = Date.parse(`${query.to}T00:00:00.000Z`) + DAY_MS
    if ((end - start) / bucketMs > MAX_AGGREGATE_BUCKETS) {
      throw new Error('Aggregate bucket count exceeds the maximum window')
    }

    const buckets = new Map<number, MonitorAggregatePoint>()
    for (let time = start; time < end; time += bucketMs) {
      buckets.set(time, {
        bucket: new Date(time).toISOString(),
        events: 0,
        errors: 0,
        apiFailures: 0,
      })
    }

    const byCategory = new Map<string, number>()
    const byErrorName = new Map<string, number>()
    const byPage = new Map<string, number>()
    const bySource = new Map<string, number>()
    const byBrowser = new Map<string, number>()
    const byDevice = new Map<string, number>()
    const bySlowApi = new Map<string, number>()
    let totalEvents = 0

    for (let day = query.from; day <= query.to; day = dateOffset(day, 1)) {
      const file = path.join(this.options.dataDir, day, 'events.jsonl')
      try {
        await stat(file)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue
        throw error
      }
      const input = createInterface({
        input: createReadStream(file, { encoding: 'utf8' }),
        crlfDelay: Infinity,
      })
      for await (const line of input) {
        if (line.length === 0) continue
        let entry: unknown
        try {
          entry = JSON.parse(line)
        } catch {
          throw new Error(`Corrupt monitor event file for ${day}`)
        }
        if (entry === null || typeof entry !== 'object' || !('receivedAt' in entry)) {
          throw new Error(`Invalid monitor event file for ${day}`)
        }
        const { receivedAt: _receivedAt, ...event } = entry as Record<string, unknown> & {
          receivedAt: string
        }
        const parsed = event as unknown as MonitorEvent
        if (query.source && parsed.source !== query.source) continue
        if (query.app && parsed.app !== query.app) continue

        totalEvents += 1
        increment(byCategory, parsed.category)
        if (parsed.source) increment(bySource, parsed.source)
        const pageName = parsed.page?.name ?? parsed.page?.path
        if (pageName) increment(byPage, pageName)
        const isError = parsed.category === 'js-error' || parsed.category === 'resource-error'
        if (isError) increment(byErrorName, parsed.error?.name ?? 'Error')
        const browser = resolveBrowserName(parsed.device?.userAgent)
        if (browser) increment(byBrowser, browser)
        const platform = parsed.device?.platform
        if (platform) increment(byDevice, platform)
        // 慢接口排行：只看接口事件且耗时超过阈值，按路由聚合。
        if (
          parsed.category === 'api' &&
          typeof parsed.durationMs === 'number' &&
          parsed.durationMs >= SLOW_API_THRESHOLD_MS
        ) {
          const route = parsed.page?.name ?? parsed.page?.path
          if (route) increment(bySlowApi, route)
        }

        const time = Date.parse(parsed.timestamp)
        if (!Number.isFinite(time)) continue
        const bucket = buckets.get(Math.floor(time / bucketMs) * bucketMs)
        if (!bucket) continue
        bucket.events += 1
        if (isError) bucket.errors += 1
        if (parsed.category === 'api' && parsed.success === false) bucket.apiFailures += 1
      }
    }

    return {
      totalEvents,
      bucket: query.bucket,
      trend: [...buckets.values()],
      byCategory: toCounts(byCategory),
      byErrorName: toCounts(byErrorName),
      byPage: toCounts(byPage),
      bySource: toCounts(bySource),
      byBrowser: toCounts(byBrowser),
      byDevice: toCounts(byDevice),
      bySlowApi: toCounts(bySlowApi),
    }
  }

  async writeLog(type: string, level: LogSeverity, fields: LogFields): Promise<void> {
    if (!this.isLogLevelEnabled(level)) return
    const safeType = /^[a-z-]+$/.test(type) ? type : 'system'
    const date = utcDate()
    const key = `${safeType}:${date}`
    await this.withFileLock(path.join(this.options.logDir, key), async () => {
      let active = this.loggers.get(key)
      if (!active) {
        const directory = path.join(this.options.logDir, safeType)
        await mkdir(directory, { recursive: true, mode: 0o700 })
        const prefix = `${date}-`
        const existing = (await readdir(directory))
          .filter(
            (name) => name.startsWith(prefix) && /^\d{4}-\d{2}-\d{2}-\d{3}\.jsonl$/.test(name),
          )
          .sort()
          .reverse()
        const index = existing.length ? Number(existing[0]!.slice(11, 14)) : 0
        const filename = path.join(directory, `${date}-${String(index).padStart(3, '0')}.jsonl`)
        let bytes = 0
        try {
          bytes = (await stat(filename)).size
        } catch (error) {
          if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
        }
        this.closeLoggersForType(safeType, key)
        const created = this.createLogger(safeType, date, index)
        active = { bytes, index, logger: created.logger, destination: created.destination }
        this.loggers.set(key, active)
      }
      const estimate = Buffer.byteLength(JSON.stringify(fields)) + 256
      if (active.bytes + estimate > this.options.maxLogFileBytes - 1024) {
        this.closeEntry(active)
        active.index += 1
        active.bytes = 0
        const created = this.createLogger(safeType, date, active.index)
        active.logger = created.logger
        active.destination = created.destination
      }
      active.logger[level]({ ...fields, type: safeType }, fields.message ?? 'monitor request')
      active.bytes += estimate
    })
    await this.cleanupLogs(safeType)
  }

  async cleanup(now = new Date()): Promise<void> {
    await Promise.all([
      this.cleanupDateDirectories(this.options.dataDir, this.options.dataRetentionDays, now),
      this.cleanupLogs(undefined, now),
    ])
  }

  private async withFileLock<T>(file: string, operation: () => Promise<T>): Promise<T> {
    const previous = this.locks.get(file) ?? Promise.resolve()
    let release!: () => void
    const current = new Promise<void>((resolve) => {
      release = resolve
    })
    const queued = previous.then(() => current)
    this.locks.set(file, queued)
    await previous
    try {
      return await operation()
    } finally {
      release()
      if (this.locks.get(file) === queued) this.locks.delete(file)
    }
  }

  private createLogger(
    type: string,
    date: string,
    index: number,
  ): { logger: Logger; destination: PinoDestination } {
    const directory = path.join(this.options.logDir, type)
    const filename = path.join(directory, `${date}-${String(index).padStart(3, '0')}.jsonl`)
    void mkdir(directory, { recursive: true, mode: 0o700 })
    const destination = pino.destination({ dest: filename, sync: true, mkdir: true })
    const logger = pino(
      {
        level: this.options.logLevel,
        redact: {
          paths: [
            'authorization',
            'cookie',
            'set-cookie',
            'password',
            'token',
            'secret',
            'userId',
            'sessionId',
            'body',
            '*.authorization',
            '*.cookie',
            '*.password',
            '*.token',
            '*.secret',
            '*.userId',
            '*.sessionId',
            '*.body',
          ],
          censor: '[REDACTED]',
        },
      },
      destination,
    )
    return { logger, destination }
  }

  private isLogLevelEnabled(level: LogSeverity): boolean {
    const threshold = { info: 0, warn: 1, error: 2, silent: 3 }[this.options.logLevel]
    return { info: 0, warn: 1, error: 2 }[level] >= threshold
  }

  private async cleanupDateDirectories(
    root: string,
    retentionDays: number,
    now: Date,
  ): Promise<void> {
    let names: string[]
    try {
      names = await readdir(root)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
    const cutoff = utcDate(new Date(now.getTime() - retentionDays * DAY_MS))
    for (const name of names) {
      if (!isValidDate(name) || name >= cutoff) continue
      const target = path.join(root, name)
      const entries = await readdir(target)
      await Promise.all(entries.map((entry) => unlink(path.join(target, entry))))
      await rmdir(target)
    }
  }

  private async cleanupLogs(type?: string, now = new Date()): Promise<void> {
    let types: string[]
    try {
      types = type ? [type] : await readdir(this.options.logDir)
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return
      throw error
    }
    const cutoff = utcDate(new Date(now.getTime() - this.options.logRetentionDays * DAY_MS))
    for (const logType of types) {
      const directory = path.join(this.options.logDir, logType)
      let filenames: string[]
      try {
        filenames = await readdir(directory)
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') continue
        throw error
      }
      const eligible = filenames.filter((filename) =>
        /^\d{4}-\d{2}-\d{2}-\d{3}\.jsonl$/.test(filename),
      )
      for (const filename of eligible) {
        if (filename.slice(0, 10) < cutoff) await unlink(path.join(directory, filename))
      }
      const remaining = (await readdir(directory))
        .filter((filename) => /^\d{4}-\d{2}-\d{2}-\d{3}\.jsonl$/.test(filename))
        .sort()
        .reverse()
      for (const filename of remaining.slice(MAX_LOG_FILES_PER_TYPE)) {
        await unlink(path.join(directory, filename))
      }
    }
  }
}
