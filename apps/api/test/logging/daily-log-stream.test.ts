import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import { DailyLogStream } from '../../src/common/daily-log-stream.js'

const temporaryDirectories: string[] = []

function createLogDirectory(): string {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), '3d-api-log-test-'))
  temporaryDirectories.push(directory)
  return directory
}

async function closeStream(stream: DailyLogStream): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    stream.once('error', reject)
    stream.end(resolve)
  })
}

afterEach(() => {
  for (const directory of temporaryDirectories.splice(0)) {
    fs.rmSync(directory, { recursive: true, force: true })
  }
})

describe('DailyLogStream', () => {
  it('writes categories to separate UTC-dated files', async () => {
    const logDir = createLogDirectory()
    let now = new Date('2026-03-19T23:59:59.000Z')
    const stream = new DailyLogStream({
      logDir,
      maxFileBytes: 1024,
      retentionDays: 30,
      now: () => now,
      cleanupIntervalMs: 60_000,
    })

    stream.write(`${JSON.stringify({ logType: 'access', msg: 'request.completed' })}\n`)
    now = new Date('2026-03-20T00:00:01.000Z')
    stream.write(`${JSON.stringify({ logType: 'security', msg: 'auth.login.succeeded' })}\n`)
    await closeStream(stream)

    expect(fs.existsSync(path.join(logDir, 'access', 'access-2026-03-19.log'))).toBe(true)
    expect(fs.existsSync(path.join(logDir, 'security', 'security-2026-03-20.log'))).toBe(true)
    expect(fs.existsSync(path.join(logDir, 'app', 'app-2026-03-20.log'))).toBe(false)
  })

  it('rotates a category file when the next record exceeds the configured size', async () => {
    const logDir = createLogDirectory()
    const stream = new DailyLogStream({
      logDir,
      maxFileBytes: 40,
      retentionDays: 30,
      now: () => new Date('2026-03-19T12:00:00.000Z'),
      cleanupIntervalMs: 60_000,
    })
    const record = `${JSON.stringify({ logType: 'error', msg: 'failed' })}\n`

    stream.write(record)
    stream.write(record)
    await closeStream(stream)

    expect(fs.existsSync(path.join(logDir, 'error', 'error-2026-03-19.log'))).toBe(true)
    expect(fs.existsSync(path.join(logDir, 'error', 'error-2026-03-19.1.log'))).toBe(true)
  })

  it('removes expired log files without touching retained dates', async () => {
    const logDir = createLogDirectory()
    const appDirectory = path.join(logDir, 'app')
    fs.mkdirSync(appDirectory)
    fs.writeFileSync(path.join(appDirectory, 'app-2026-01-01.log'), 'expired')
    fs.writeFileSync(path.join(appDirectory, 'app-2026-03-01.log'), 'retained')
    const stream = new DailyLogStream({
      logDir,
      maxFileBytes: 1024,
      retentionDays: 30,
      now: () => new Date('2026-03-20T00:00:00.000Z'),
      cleanupIntervalMs: 60_000,
    })

    await closeStream(stream)

    expect(fs.existsSync(path.join(appDirectory, 'app-2026-01-01.log'))).toBe(false)
    expect(fs.existsSync(path.join(appDirectory, 'app-2026-03-01.log'))).toBe(true)
  })
})
