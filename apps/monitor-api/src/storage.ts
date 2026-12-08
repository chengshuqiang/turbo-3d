import { createReadStream } from 'node:fs'
import { appendFile, mkdir, readdir, rmdir, stat, unlink } from 'node:fs/promises'
import path from 'node:path'
import { createInterface } from 'node:readline'
import pino, { type Logger } from 'pino'
import { MAX_LOG_FILES_PER_TYPE, MAX_QUERY_DAYS } from './constants.js'
import type { MonitorEvent } from './schemas.js'
import { MonitorApiError } from './api-error.js'

export interface StorageOptions {
  dataDir: string
  logDir: string
  dataRetentionDays: number
  logRetentionDays: number
  logLevel: 'info' | 'warn' | 'error' | 'silent'
  maxLogFileBytes: number
  maxDailyDataBytes: number
}

export interface EventQuery {
  from: string
  to: string
  category?: string
  app?: string
  limit: number
}

export interface LogFields {
  requestId?: string
  method?: string
  route?: string
  statusCode?: number
  durationMs?: number
  count?: number
  message?: string
}

function isValidDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(`${date}T00:00:00.000Z`)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

function utcDate(date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

function dateOffset(date: string, days: number): string {
  const result = new Date(`${date}T00:00:00.000Z`)
  result.setUTCDate(result.getUTCDate() + days)
  return utcDate(result)
}

type PinoDestination = ReturnType<typeof pino.destination>

interface LogEntry {
  bytes: number
  index: number
  logger: Logger
  destination: PinoDestination
}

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

  async queryEvents(query: EventQuery): Promise<{ events: MonitorEvent[]; hasMore: boolean }> {
    if (!isValidDate(query.from) || !isValidDate(query.to) || query.from > query.to) {
      throw new Error('Invalid date range')
    }
    const spanDays =
      Math.floor(
        (Date.parse(`${query.to}T00:00:00.000Z`) - Date.parse(`${query.from}T00:00:00.000Z`)) /
          86_400_000,
      ) + 1
    if (spanDays > MAX_QUERY_DAYS) throw new Error('Date range exceeds the maximum query window')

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
          (query.app && event.app !== query.app)
        )
          continue
        found.push(event as MonitorEvent)
        if (found.length > query.limit + 1) found.shift()
      }
    }
    const newestFirst = found.reverse()
    return { events: newestFirst.slice(0, query.limit), hasMore: newestFirst.length > query.limit }
  }

  async writeLog(type: string, level: 'info' | 'warn' | 'error', fields: LogFields): Promise<void> {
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

  private isLogLevelEnabled(level: 'info' | 'warn' | 'error'): boolean {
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
    const cutoff = utcDate(new Date(now.getTime() - retentionDays * 86_400_000))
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
    const cutoff = utcDate(new Date(now.getTime() - this.options.logRetentionDays * 86_400_000))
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
