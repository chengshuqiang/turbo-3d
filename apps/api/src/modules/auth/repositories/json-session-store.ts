import fs from 'node:fs'
import path from 'node:path'
import session from 'express-session'
import { z } from 'zod'
import { AUTH_SESSION_MAX_AGE_MS } from '../../../common/constant.js'
import { writeJsonFileAtomically } from '../../../common/json-file.js'

const SESSION_FILE_FORMAT_VERSION = 1
const sessionFileSchema = z.strictObject({
  formatVersion: z.literal(SESSION_FILE_FORMAT_VERSION),
  sessions: z.array(
    z.strictObject({
      id: z.string().min(1),
      data: z.unknown(),
      expiresAt: z.number().int().nonnegative(),
    }),
  ),
})

type SessionFile = z.infer<typeof sessionFileSchema>
type StoredSession = SessionFile['sessions'][number]

export interface LegacySessionRecord {
  sid: string
  sess: string
  expires_at: number
}

function isSessionData(value: unknown): value is session.SessionData {
  if (typeof value !== 'object' || value === null || !('cookie' in value)) {
    return false
  }
  const record = value as Record<string, unknown>
  if (typeof record.cookie !== 'object' || record.cookie === null) {
    return false
  }
  return (
    (record.userId === undefined || typeof record.userId === 'string') &&
    (record.csrfToken === undefined || typeof record.csrfToken === 'string')
  )
}

function expiresAt(data: session.SessionData): number {
  const expiry = data.cookie.expires
  if (expiry instanceof Date) {
    return expiry.getTime()
  }
  const maxAge = data.cookie.maxAge
  return Date.now() + (typeof maxAge === 'number' ? maxAge : AUTH_SESSION_MAX_AGE_MS)
}

/** 基于本地 JSON 文件保存服务端会话；会话令牌不写入浏览器存储。 */
export class JsonSessionStore extends session.Store {
  private readonly filePath: string

  constructor(filePath: string) {
    super()
    this.filePath = filePath
    fs.mkdirSync(path.dirname(filePath), { recursive: true, mode: 0o700 })
    if (!fs.existsSync(filePath)) {
      this.writeFile({ formatVersion: SESSION_FILE_FORMAT_VERSION, sessions: [] })
    }
    this.removeExpiredSessions()
  }

  get(sid: string, callback: (error: unknown, data?: session.SessionData | null) => void): void {
    try {
      const file = this.readFile()
      const stored = file.sessions.find((item) => item.id === sid)
      if (!stored || stored.expiresAt <= Date.now() || !isSessionData(stored.data)) {
        if (stored) {
          this.writeFile({
            ...file,
            sessions: file.sessions.filter((item) => item.id !== sid),
          })
        }
        callback(null, null)
        return
      }
      callback(null, stored.data)
    } catch (error) {
      callback(error)
    }
  }

  set(sid: string, data: session.SessionData, callback?: (error?: unknown) => void): void {
    try {
      const serialized = JSON.parse(JSON.stringify(data)) as unknown
      if (!isSessionData(serialized)) {
        throw new Error('会话数据结构无效，未保存')
      }
      const file = this.readFile()
      const record: StoredSession = { id: sid, data: serialized, expiresAt: expiresAt(data) }
      const existingIndex = file.sessions.findIndex((item) => item.id === sid)
      const sessions = [...file.sessions]
      if (existingIndex < 0) {
        sessions.push(record)
      } else {
        sessions[existingIndex] = record
      }
      this.writeFile({ ...file, sessions })
      callback?.()
    } catch (error) {
      callback?.(error)
    }
  }

  destroy(sid: string, callback?: (error?: unknown) => void): void {
    try {
      const file = this.readFile()
      this.writeFile({
        ...file,
        sessions: file.sessions.filter((item) => item.id !== sid),
      })
      callback?.()
    } catch (error) {
      callback?.(error)
    }
  }

  override touch(sid: string, data: session.SessionData, callback?: () => void): void {
    try {
      const file = this.readFile()
      const index = file.sessions.findIndex((item) => item.id === sid)
      if (index < 0) {
        callback?.()
        return
      }
      const sessions = [...file.sessions]
      sessions[index] = { ...sessions[index]!, expiresAt: expiresAt(data) }
      this.writeFile({ ...file, sessions })
      callback?.()
    } catch (error) {
      this.emit('error', error)
      callback?.()
    }
  }

  override length(callback: (error: unknown, length?: number) => void): void {
    try {
      const file = this.removeExpiredSessions()
      callback(null, file.sessions.length)
    } catch (error) {
      callback(error)
    }
  }

  override clear(callback?: (error?: unknown) => void): void {
    try {
      this.writeFile({ formatVersion: SESSION_FILE_FORMAT_VERSION, sessions: [] })
      callback?.()
    } catch (error) {
      callback?.(error)
    }
  }

  importLegacySessions(rows: readonly LegacySessionRecord[]): void {
    const file = this.readFile()
    const sessions = [...file.sessions]
    const ids = new Set(sessions.map((item) => item.id))

    for (const row of rows) {
      if (row.expires_at <= Date.now() || ids.has(row.sid)) {
        continue
      }
      let data: unknown
      try {
        data = JSON.parse(row.sess) as unknown
      } catch (error) {
        throw new Error('旧 SQLite 会话无法解析，迁移已停止', { cause: error })
      }
      if (!isSessionData(data)) {
        throw new Error('旧 SQLite 会话结构无效，迁移已停止')
      }
      sessions.push({ id: row.sid, data, expiresAt: row.expires_at })
      ids.add(row.sid)
    }

    if (sessions.length !== file.sessions.length) {
      this.writeFile({ ...file, sessions })
    }
  }

  isHealthy(): boolean {
    try {
      this.readFile()
      return true
    } catch {
      return false
    }
  }

  private readFile(): SessionFile {
    let raw: unknown
    try {
      raw = JSON.parse(fs.readFileSync(this.filePath, 'utf8')) as unknown
    } catch (error) {
      throw new Error('会话 JSON 文件无法读取或解析', { cause: error })
    }
    const parsed = sessionFileSchema.safeParse(raw)
    if (!parsed.success) {
      throw new Error('会话 JSON 文件结构无效', { cause: parsed.error })
    }
    return parsed.data
  }

  private writeFile(file: SessionFile): void {
    writeJsonFileAtomically(this.filePath, sessionFileSchema.parse(file))
  }

  private removeExpiredSessions(): SessionFile {
    const file = this.readFile()
    const sessions = file.sessions.filter((item) => item.expiresAt > Date.now())
    if (sessions.length === file.sessions.length) {
      return file
    }
    const updated = { ...file, sessions }
    this.writeFile(updated)
    return updated
  }
}
