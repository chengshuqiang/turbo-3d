import fs from 'node:fs'
import path from 'node:path'
import { Writable } from 'node:stream'
import { LOG_CLEANUP_INTERVAL_MS, LOG_TYPES } from './constant.js'
import type { LogType } from './constant.js'

const MILLISECONDS_PER_DAY = 24 * 60 * 60 * 1000
const LOG_FILE_PATTERN = /^(app|access|error|security)-(\d{4}-\d{2}-\d{2})(?:\.(\d+))?\.log$/

export interface DailyLogStreamOptions {
  logDir: string
  maxFileBytes: number
  retentionDays: number
  now?: () => Date
  cleanupIntervalMs?: number
}

function isLogType(value: unknown): value is LogType {
  return typeof value === 'string' && (LOG_TYPES as readonly string[]).includes(value)
}

function getUtcDate(date: Date): string {
  return date.toISOString().slice(0, 10)
}

export class DailyLogStream extends Writable {
  private readonly options: Required<DailyLogStreamOptions>
  private readonly cleanupTimer: NodeJS.Timeout

  constructor(options: DailyLogStreamOptions) {
    super()
    this.options = {
      ...options,
      now: options.now ?? (() => new Date()),
      cleanupIntervalMs: options.cleanupIntervalMs ?? LOG_CLEANUP_INTERVAL_MS,
    }
    fs.mkdirSync(this.options.logDir, { recursive: true, mode: 0o700 })
    this.cleanupExpiredFiles()
    this.cleanupTimer = setInterval(
      () => this.cleanupExpiredFiles(),
      this.options.cleanupIntervalMs,
    )
    this.cleanupTimer.unref()
  }

  override _write(
    chunk: Buffer,
    _encoding: BufferEncoding,
    callback: (error?: Error | null) => void,
  ): void {
    try {
      this.writeRecord(chunk)
      callback()
    } catch (error) {
      callback(error instanceof Error ? error : new Error('Failed to write log record'))
    }
  }

  override _destroy(error: Error | null, callback: (error?: Error | null) => void): void {
    clearInterval(this.cleanupTimer)
    callback(error)
  }

  cleanupExpiredFiles(): void {
    const cutoff = getUtcDate(
      new Date(this.options.now().getTime() - this.options.retentionDays * MILLISECONDS_PER_DAY),
    )

    for (const type of LOG_TYPES) {
      const directory = path.join(this.options.logDir, type)
      if (!fs.existsSync(directory)) {
        continue
      }
      for (const fileName of fs.readdirSync(directory)) {
        const match = LOG_FILE_PATTERN.exec(fileName)
        if (match?.[1] === type && match[2] && match[2] < cutoff) {
          fs.unlinkSync(path.join(directory, fileName))
        }
      }
    }
  }

  private writeRecord(chunk: Buffer): void {
    const record = JSON.parse(chunk.toString('utf8')) as { logType?: unknown }
    const type: LogType = isLogType(record.logType) ? record.logType : 'app'
    const date = getUtcDate(this.options.now())
    const directory = path.join(this.options.logDir, type)
    fs.mkdirSync(directory, { recursive: true, mode: 0o700 })

    let rotation = 0
    let filePath = this.getFilePath(directory, type, date, rotation)
    while (fs.existsSync(filePath)) {
      const size = fs.statSync(filePath).size
      if (size === 0 || size + chunk.length <= this.options.maxFileBytes) {
        break
      }
      rotation += 1
      filePath = this.getFilePath(directory, type, date, rotation)
    }

    fs.appendFileSync(filePath, chunk, { mode: 0o600 })
  }

  private getFilePath(directory: string, type: LogType, date: string, rotation: number): string {
    const suffix = rotation === 0 ? '' : `.${rotation}`
    return path.join(directory, `${type}-${date}${suffix}.log`)
  }
}
